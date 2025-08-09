const os = require('os');
const { Pool } = require('pg');
const config = require('./config/server');

class HealthChecker {
  constructor() {
    this.checks = new Map();
    this.dbPool = null;
    this.startTime = Date.now();
    
    // Initialize database pool for health checks
    if (config.database) {
      this.dbPool = new Pool(config.database);
    }
    
    // Register default health checks
    this.registerDefaultChecks();
  }

  // Register default health checks
  registerDefaultChecks() {
    // System health check
    this.registerCheck('system', async () => {
      const uptime = process.uptime();
      const memoryUsage = process.memoryUsage();
      const cpuUsage = os.loadavg();
      
      return {
        status: 'healthy',
        uptime: Math.floor(uptime),
        memory: {
          used: Math.round(memoryUsage.heapUsed / 1024 / 1024),
          total: Math.round(memoryUsage.heapTotal / 1024 / 1024),
          external: Math.round(memoryUsage.external / 1024 / 1024),
          rss: Math.round(memoryUsage.rss / 1024 / 1024)
        },
        cpu: {
          load1: Math.round(cpuUsage[0] * 100) / 100,
          load5: Math.round(cpuUsage[1] * 100) / 100,
          load15: Math.round(cpuUsage[2] * 100) / 100
        },
        platform: os.platform(),
        arch: os.arch(),
        nodeVersion: process.version,
        pid: process.pid
      };
    });

    // Database health check
    this.registerCheck('database', async () => {
      if (!this.dbPool) {
        return {
          status: 'unhealthy',
          error: 'Database pool not configured'
        };
      }

      try {
        const client = await this.dbPool.connect();
        const result = await client.query('SELECT NOW() as current_time, version() as version');
        client.release();
        
        return {
          status: 'healthy',
          timestamp: result.rows[0].current_time,
          version: result.rows[0].version.split(' ')[0],
          connection: 'active'
        };
      } catch (error) {
        return {
          status: 'unhealthy',
          error: error.message,
          connection: 'failed'
        };
      }
    });

    // Application health check
    this.registerCheck('application', async () => {
      const appUptime = Date.now() - this.startTime;
      
      return {
        status: 'healthy',
        uptime: Math.floor(appUptime / 1000),
        environment: process.env.NODE_ENV || 'development',
        version: process.env.npm_package_version || '1.0.0',
        timestamp: new Date().toISOString()
      };
    });

    // Disk space check
    this.registerCheck('disk', async () => {
      try {
        const fs = require('fs');
        const path = require('path');
        
        // Check uploads directory
        const uploadsPath = path.join(__dirname, '../uploads');
        const uploadsStats = fs.statSync(uploadsPath);
        
        // Check logs directory
        const logsPath = path.join(__dirname, '../logs');
        const logsStats = fs.statSync(logsPath);
        
        return {
          status: 'healthy',
          uploads: {
            path: uploadsPath,
            exists: true,
            permissions: (uploadsStats.mode & parseInt('777', 8)).toString(8)
          },
          logs: {
            path: logsPath,
            exists: true,
            permissions: (logsStats.mode & parseInt('777', 8)).toString(8)
          }
        };
      } catch (error) {
        return {
          status: 'unhealthy',
          error: error.message
        };
      }
    });

    // Network connectivity check
    this.registerCheck('network', async () => {
      try {
        const dns = require('dns').promises;
        await dns.lookup('google.com');
        
        return {
          status: 'healthy',
          internet: 'connected',
          dns: 'working'
        };
      } catch (error) {
        return {
          status: 'unhealthy',
          internet: 'disconnected',
          dns: 'failed',
          error: error.message
        };
      }
    });
  }

  // Register a custom health check
  registerCheck(name, checkFunction) {
    this.checks.set(name, checkFunction);
  }

  // Remove a health check
  removeCheck(name) {
    this.checks.delete(name);
  }

  // Run a specific health check
  async runCheck(name) {
    const check = this.checks.get(name);
    if (!check) {
      throw new Error(`Health check '${name}' not found`);
    }

    try {
      const result = await check();
      return {
        name,
        timestamp: new Date().toISOString(),
        ...result
      };
    } catch (error) {
      return {
        name,
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  // Run all health checks
  async runAllChecks() {
    const results = {};
    const startTime = Date.now();

    for (const [name, check] of this.checks) {
      try {
        results[name] = await this.runCheck(name);
      } catch (error) {
        results[name] = {
          name,
          status: 'unhealthy',
          error: error.message,
          timestamp: new Date().toISOString()
        };
      }
    }

    const endTime = Date.now();
    const overallStatus = this.determineOverallStatus(results);

    return {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      responseTime: endTime - startTime,
      checks: results
    };
  }

  // Determine overall health status
  determineOverallStatus(results) {
    const statuses = Object.values(results).map(result => result.status);
    
    if (statuses.includes('unhealthy')) {
      return 'unhealthy';
    } else if (statuses.includes('degraded')) {
      return 'degraded';
    } else {
      return 'healthy';
    }
  }

  // Get detailed health information
  async getDetailedHealth() {
    const health = await this.runAllChecks();
    
    // Add system information
    health.system = {
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      nodeVersion: process.version,
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      cpu: os.cpus().length,
      load: os.loadavg()
    };

    // Add configuration summary
    health.config = {
      environment: process.env.NODE_ENV || 'development',
      port: config.port,
      host: config.host,
      database: {
        host: config.database.host,
        port: config.database.port,
        database: config.database.database
      }
    };

    return health;
  }

  // Get simple health status (for load balancers)
  async getSimpleHealth() {
    const health = await this.runAllChecks();
    return {
      status: health.status,
      timestamp: health.timestamp
    };
  }

  // Cleanup resources
  async cleanup() {
    if (this.dbPool) {
      await this.dbPool.end();
    }
  }
}

// Create singleton instance
const healthChecker = new HealthChecker();

// Graceful shutdown
process.on('SIGTERM', async () => {
  await healthChecker.cleanup();
  process.exit(0);
});

process.on('SIGINT', async () => {
  await healthChecker.cleanup();
  process.exit(0);
});

module.exports = healthChecker;
