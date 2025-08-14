module.exports = {
  apps: [{
    name: 'rop-reporting',
    script: 'server/start.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development',
      PORT: 3000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    // Process management
    min_uptime: '10s',
    max_restarts: 10,
    restart_delay: 4000,
    
    // Logging
    log_file: './logs/combined.log',
    out_file: './logs/out.log',
    error_file: './logs/error.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    
    // Monitoring
    watch: false,
    ignore_watch: ['node_modules', 'logs', 'uploads'],
    
    // Performance
    node_args: '--max-old-space-size=2048',
    
    // Health check
    health_check_grace_period: 3000,
    
    // Auto restart on file changes (development only)
    watch_delay: 1000,
    
    // Environment variables
    env_file: '.env'
  }]
};
