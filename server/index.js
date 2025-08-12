const express = require('express');
const cors = require('cors');
const sql = require('mssql');
const { Pool } = require('pg');
const path = require('path');
const multer = require('multer');
const XLSX = require('xlsx');


require('dotenv').config();
const dns = require('dns').promises;
const net = require('net');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Multer configuration for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/csv'
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel or CSV files are allowed'), false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Database configurations
const sqlServerConfig = {
  server: '10.14.25.100',
  port: 30002,
  database: 'DataMart',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: {
    encrypt: false,
    trustServerCertificate: true,
    enableArithAbort: true,
    connectTimeout: 30000,
    requestTimeout: 30000,
  }
};

const postgresConfig = {
  host: process.env.PG_HOST || '10.14.25.100',
  port: Number(process.env.PG_PORT) || 5432,
  database: process.env.PG_DATABASE || 'datamart',
  user: process.env.PG_USER,
  password: process.env.PG_PASSWORD,
  ssl: /^(true|1|yes|on)$/i.test(String(process.env.PG_SSL || '')) ? { rejectUnauthorized: false } : false,
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 30000, // Increased timeout to 30 seconds
  query_timeout: 60000, // Query timeout to 60 seconds
  statement_timeout: 60000, // Statement timeout to 60 seconds
  application_name: process.env.PG_APP_NAME || 'rop-reporting',
};

// Database connection pools
let sqlServerPool;
let postgresPool;
let activeDatabase = 'postgresql'; // Default to PostgreSQL since we have a working connection

async function connectSQLServer() {
  try {
    sqlServerPool = await sql.connect(sqlServerConfig);
    console.log('✅ Connected to SQL Server DataMart database');
    return true;
  } catch (err) {
    console.error('❌ SQL Server connection failed:', err.message);
    return false;
  }
}

async function connectPostgreSQL(retries = 3) {
  try {
    if (postgresPool) {
      await postgresPool.end().catch(() => {});
      postgresPool = null;
    }
    postgresPool = new Pool(postgresConfig);
    const client = await postgresPool.connect();
    const test = await client.query('SELECT NOW() as now, version()');
    client.release();
    console.log(`✅ Connected to PostgreSQL/Greenplum at ${postgresConfig.host}:${postgresConfig.port} - ${test.rows[0].version}`);
    return true;
  } catch (err) {
    console.error(`❌ PostgreSQL/Greenplum connection failed to ${postgresConfig.host}:${postgresConfig.port} [code=${err.code || 'unknown'}]: ${err.message}`);
    if (retries > 0) {
      const wait = (4 - retries) * 1000;
      console.log(`↻ Retrying in ${wait}ms... (${retries} retries left)`);
      await new Promise(r => setTimeout(r, wait));
      return connectPostgreSQL(retries - 1);
    }
    return false;
  }
}

async function connectDB() {
  console.log('🔄 Initializing database connections...');
  
  // Try SQL Server first
  const sqlServerConnected = await connectSQLServer();
  
  // Try PostgreSQL/Greenplum
  const postgresConnected = await connectPostgreSQL();
  
  if (!sqlServerConnected && !postgresConnected) {
    console.log('⚠️  No database connections available - starting server with mock data');
    console.log('📊 Server will operate with mock data for development purposes');
  } else {
    console.log('✅ Database connection(s) established');
  }
  
  // Always set active database to postgresql if available, otherwise use mock
  if (postgresConnected) {
    activeDatabase = 'postgresql';
  } else if (sqlServerConnected) {
    activeDatabase = 'sqlserver';
  } else {
    activeDatabase = 'mock';
  }
  
  console.log(`🎯 Active database: ${activeDatabase}`);
}

// Lightweight TCP probe for diagnostics
function probeTcp(host, port, timeout = 3000) {
  return new Promise(resolve => {
    const socket = net.createConnection({ host, port });
    let settled = false;
    const done = (ok, reason) => {
      if (settled) return;
      settled = true;
      try { socket.destroy(); } catch {}
      resolve({ ok, reason });
    };
    socket.setTimeout(timeout, () => done(false, 'timeout'));
    socket.on('connect', () => done(true));
    socket.on('error', (err) => done(false, err.code || err.message));
  });
}

// Generate mock CDR records function
function generateMockCDRRecords(count = 50) {
  const mockRecords = [];
  const callTypes = ['voice', 'data', 'sms'];
  const sites = ['MUSCAT', 'SALALAH', 'SOHAR', 'SUR', 'NIZWA'];
  const regions = ['Muscat', 'Dhufar', 'Batinah North', 'Ash Shrqiya South', 'Ad Dakhiliyah'];
  
  for (let i = 0; i < count; i++) {
    const startTime = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000);
    const duration = Math.floor(Math.random() * 3600) + 1;
    const endTime = new Date(startTime.getTime() + duration * 1000);
    
    mockRecords.push({
      ID: `mock_${i + 1}`,
      CallerNumber: `968${Math.floor(Math.random() * 90000000) + 10000000}`,
      CalleeNumber: `968${Math.floor(Math.random() * 90000000) + 10000000}`,
      CallStartTime: startTime.toISOString(),
      CallEndTime: endTime.toISOString(),
      Duration: duration.toString(),
      CallType: callTypes[Math.floor(Math.random() * callTypes.length)],
      CellID: `CELL${String(i + 1).padStart(3, '0')}`,
      SiteName: sites[Math.floor(Math.random() * sites.length)],
      Latitude: (Math.random() * 10 + 15).toFixed(6),
      Longitude: (Math.random() * 10 + 50).toFixed(6)
    });
  }
  
  return mockRecords;
}

// In-memory logs storage (in production, this would be a database)
let activityLogs = [];

// Logging function
function logActivity(action, description, userId, ipAddress = null) {
  const logEntry = {
    id: Date.now().toString(),
    action,
    description,
    userId,
    timestamp: new Date().toISOString(),
    ipAddress,
    userAgent: null
  };
  
  activityLogs.push(logEntry);
  
  // Keep only last 1000 logs in memory
  if (activityLogs.length > 1000) {
    activityLogs = activityLogs.slice(-1000);
  }
  
  console.log(`[LOG] ${action}: ${description} by ${userId}`);
}

// Initialize database connections
connectDB();

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.sendStatus(401);
  }

  // In a real application, you would verify the JWT token here
  // For now, we'll just check if it exists
  if (token === 'demo-token') {
    // Minimal identity propagation; in real life verify a JWT
    req.user = { username: req.headers['x-username'] || 'demo' };
    next();
  } else {
    res.sendStatus(403);
  }
};

// Routes

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const healthStatus = {
      status: 'healthy',
      server: 'running',
      timestamp: new Date().toISOString(),
      databases: {
        sqlserver: 'disconnected',
        postgresql: 'disconnected'
      }
    };

    // Test SQL Server connection
    if (sqlServerPool) {
      try {
        await sqlServerPool.request().query('SELECT 1 as test');
        healthStatus.databases.sqlserver = 'connected';
      } catch (err) {
        healthStatus.databases.sqlserver = 'error';
        console.error('SQL Server health check failed:', err.message);
      }
    }

    // Test PostgreSQL connection
    if (postgresPool) {
      try {
        const client = await postgresPool.connect();
        await client.query('SELECT NOW()');
        client.release();
        healthStatus.databases.postgresql = 'connected';
      } catch (err) {
        healthStatus.databases.postgresql = 'error';
        console.error('PostgreSQL health check failed:', err.message);
      }
    }

    // Determine overall status
    const connectedDBs = Object.values(healthStatus.databases).filter(status => status === 'connected').length;
    if (connectedDBs === 0) {
      healthStatus.status = 'degraded';
    }

    res.json(healthStatus);
  } catch (err) {
    res.json({
      status: 'error',
      server: 'running',
      error: err.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Authentication routes
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  
  // Simple authentication - in production, verify against database
  const validCredentials = [
    { username: 'majid.habsi', password: 'Oman123!', email: 'majid.habsi@vodafone.om', role: 'admin' },
    { username: 'admin', password: 'admin123', email: 'admin@example.com', role: 'admin' },
    { username: 'demo', password: 'demo123', email: 'demo@example.com', role: 'user' },
    { username: 'operator', password: 'operator123', email: 'operator@example.com', role: 'operator' },
    { username: 'manager', password: 'manager123', email: 'manager@example.com', role: 'manager' }
  ];

  const isValid = validCredentials.some(
    cred => cred.username === username && cred.password === password
  );

  if (isValid) {
    const user = validCredentials.find(cred => cred.username === username);
    logActivity('LOGIN', `User logged in successfully`, username, req.ip);
    res.json({
      token: 'demo-token',
      user: { 
        username, 
        email: user.email,
        role: user.role 
      }
    });
  } else {
    logActivity('LOGIN_FAILED', `Failed login attempt for username: ${username}`, 'system', req.ip);
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

app.post('/api/auth/logout', authenticateToken, (req, res) => {
  logActivity('LOGOUT', 'User logged out', req.user?.username || 'unknown', req.ip);
  res.json({ message: 'Logged out successfully' });
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({ user: req.user || { username: 'demo', role: 'user' } });
});

// Database management endpoints
app.get('/api/database/status', authenticateToken, async (req, res) => {
  try {
    const status = {
      activeDatabase,
      connections: {
        sqlserver: !!sqlServerPool,
        postgresql: !!postgresPool
      },
      config: {
        sqlserver: {
          host: sqlServerConfig.server,
          port: sqlServerConfig.port,
          database: sqlServerConfig.database,
          user: sqlServerConfig.user ? '***' : null
        },
        postgresql: {
          host: postgresConfig.host,
          port: postgresConfig.port,
          database: postgresConfig.database,
          user: postgresConfig.user ? '***' : null
        }
      }
    };
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Diagnostics endpoint for Postgres/Greenplum connectivity
app.get('/api/database/diagnostics', authenticateToken, async (req, res) => {
  try {
    const host = postgresConfig.host;
    const port = postgresConfig.port;
    const diag = {
      activeDatabase,
      postgres: {
        host,
        port,
        ssl: !!postgresConfig.ssl,
        user_set: !!postgresConfig.user,
        database: postgresConfig.database,
        application_name: postgresConfig.application_name || null
      }
    };

    try {
      const lookup = await dns.lookup(host);
      diag.postgres.dns = { address: lookup.address, family: lookup.family };
    } catch (e) {
      diag.postgres.dns = { error: e.code || e.message };
    }

    diag.postgres.tcp = await probeTcp(host, port);

    if (postgresPool) {
      try {
        const client = await postgresPool.connect();
        const info = await client.query('SELECT current_database() AS db, current_user AS usr');
        client.release();
        diag.postgres.sql = { ok: true, ...info.rows[0] };
      } catch (e) {
        diag.postgres.sql = { ok: false, code: e.code, message: e.message };
      }
    } else {
      diag.postgres.sql = { ok: false, message: 'pool not initialized' };
    }

    res.json(diag);
  } catch (err) {
    res.status(500).json({ error: 'Diagnostics failed', message: err.message });
  }
});

// Greenplum/PostgreSQL info endpoint
app.get('/api/database/greenplum/info', authenticateToken, async (req, res) => {
  try {
    if (!postgresPool) return res.status(503).json({ error: 'PostgreSQL/Greenplum not connected' });
    const client = await postgresPool.connect();
    const info = {};
    try {
      const v = await client.query('SELECT version()');
      info.version = v.rows[0].version;
    } catch (e) {
      info.version = { error: e.code || e.message };
    }
    try {
      const r = await client.query("SELECT current_setting('gp_role', true) AS gp_role");
      info.gp_role = r.rows[0] ? r.rows[0].gp_role : null;
    } catch (e) {
      info.gp_role = { error: e.code || e.message };
    }
    try {
      const seg = await client.query('SELECT content, role, preferred_role, address, port FROM gp_segment_configuration LIMIT 10');
      info.gp_segment_configuration = seg.rows;
    } catch (e) {
      info.gp_segment_configuration = { error: e.code || e.message };
    }
    client.release();
    res.json(info);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch Greenplum info', message: err.message });
  }
});

app.post('/api/database/switch', authenticateToken, async (req, res) => {
  try {
    const { database } = req.body;
    
    if (database === 'sqlserver' && sqlServerPool) {
      activeDatabase = 'sqlserver';
      res.json({ 
        message: 'Switched to SQL Server',
        activeDatabase: 'sqlserver'
      });
    } else if (database === 'postgresql' && postgresPool) {
      activeDatabase = 'postgresql';
      res.json({ 
        message: 'Switched to PostgreSQL/Greenplum',
        activeDatabase: 'postgresql'
      });
    } else {
      res.status(400).json({ 
        error: 'Database not available or not connected',
        available: {
          sqlserver: !!sqlServerPool,
          postgresql: !!postgresPool
        }
      });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/database/reconnect', authenticateToken, async (req, res) => {
  try {
    const { database } = req.body;
    
    if (database === 'sqlserver') {
      if (sqlServerPool) {
        await sqlServerPool.close();
      }
      const connected = await connectSQLServer();
      res.json({ 
        message: connected ? 'SQL Server reconnected' : 'SQL Server reconnection failed',
        connected
      });
    } else if (database === 'postgresql') {
      if (postgresPool) {
        await postgresPool.end();
      }
      const connected = await connectPostgreSQL();
      res.json({ 
        message: connected ? 'PostgreSQL reconnected' : 'PostgreSQL reconnection failed',
        connected
      });
    } else {
      res.status(400).json({ error: 'Invalid database type' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update database configuration
app.post('/api/database/config', authenticateToken, async (req, res) => {
  try {
    const { database, config } = req.body;
    
    if (database === 'sqlserver') {
      // Update SQL Server configuration
      Object.assign(sqlServerConfig, config);
      
      // Close existing connection if any
      if (sqlServerPool) {
        await sqlServerPool.close();
        sqlServerPool = null;
      }
      
      // Try to connect with new configuration
      const connected = await connectSQLServer();
      
      res.json({
        message: connected ? 'SQL Server configuration updated and connected' : 'SQL Server configuration updated but connection failed',
        connected,
        config: {
          host: sqlServerConfig.server,
          port: sqlServerConfig.port,
          database: sqlServerConfig.database,
          user: sqlServerConfig.user ? '***' : null
        }
      });
    } else if (database === 'postgresql') {
      // Update PostgreSQL configuration
      Object.assign(postgresConfig, {
        host: config.host || postgresConfig.host,
        port: config.port || postgresConfig.port,
        database: config.database || postgresConfig.database,
        user: config.user || postgresConfig.user,
        password: config.password || postgresConfig.password,
        ssl: /^(true|1|yes|on)$/i.test(String(config.ssl)) ? { rejectUnauthorized: false } : false
      });
      
      // Close existing connection if any
      if (postgresPool) {
        await postgresPool.end();
        postgresPool = null;
      }
      
      // Try to connect with new configuration
      const connected = await connectPostgreSQL();
      
      res.json({
        message: connected ? 'PostgreSQL configuration updated and connected' : 'PostgreSQL configuration updated but connection failed',
        connected,
        config: {
          host: postgresConfig.host,
          port: postgresConfig.port,
          database: postgresConfig.database,
          user: postgresConfig.user ? '***' : null
        }
      });
    } else {
      res.status(400).json({ error: 'Invalid database type' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Logging endpoints
app.post('/api/logs', authenticateToken, async (req, res) => {
  try {
    const { action, description, userId, timestamp } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    
    logActivity(action, description, userId, ipAddress);
    
    res.json({ message: 'Activity logged successfully' });
  } catch (error) {
    console.error('Error logging activity:', error);
    res.status(500).json({ error: 'Failed to log activity' });
  }
});

app.get('/api/logs', authenticateToken, async (req, res) => {
  try {
    const { action, userId, startDate, endDate, limit = 100 } = req.query;
    
    let filteredLogs = [...activityLogs];
    
    // Filter by action
    if (action && action !== 'all') {
      filteredLogs = filteredLogs.filter(log => log.action === action);
    }
    
    // Filter by user
    if (userId) {
      filteredLogs = filteredLogs.filter(log => log.userId === userId);
    }
    
    // Filter by date range
    if (startDate) {
      filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) >= new Date(startDate));
    }
    
    if (endDate) {
      filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) <= new Date(endDate));
    }
    
    // Sort by timestamp (newest first)
    filteredLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    // Apply limit
    filteredLogs = filteredLogs.slice(0, parseInt(limit));
    
    res.json({
      logs: filteredLogs,
      total: filteredLogs.length,
      totalAll: activityLogs.length
    });
  } catch (error) {
    console.error('Error fetching logs:', error);
    res.status(500).json({ error: 'Failed to fetch logs' });
  }
});

// CDR Records routes
app.get('/api/cdr/records', authenticateToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;
    
    const currentPool = activeDatabase === 'sqlserver' ? sqlServerPool : postgresPool;
    
    if (!currentPool) {
      // Return mock data if database is not connected
      const mockRecords = generateMockCDRRecords(limit);
      logActivity('DATABASE_QUERY', `Fetched ${mockRecords.length} CDR records (mock data)`, req.user?.username || 'unknown', req.ip);
      return res.json({
        records: mockRecords,
        pagination: {
          currentPage: page,
          totalPages: 1,
          totalRecords: limit,
          hasNextPage: false,
          hasPrevPage: false
        }
      });
    }

    console.log(`Fetching CDR records from ${activeDatabase.toUpperCase()} database...`);
    
    let query, countQuery;
    
    if (activeDatabase === 'sqlserver') {
      query = `
        SELECT 
          ISNULL(CAST(id AS VARCHAR(50)), '') AS ID,
          ISNULL(CAST(caller_number AS VARCHAR(20)), '') AS CallerNumber,
          ISNULL(CAST(callee_number AS VARCHAR(20)), '') AS CalleeNumber,
          ISNULL(CAST(call_start_time AS VARCHAR(30)), '') AS CallStartTime,
          ISNULL(CAST(call_end_time AS VARCHAR(30)), '') AS CallEndTime,
          ISNULL(CAST(duration AS VARCHAR(10)), '') AS Duration,
          ISNULL(CAST(call_type AS VARCHAR(20)), '') AS CallType,
          ISNULL(CAST(cell_id AS VARCHAR(20)), '') AS CellID,
          ISNULL(CAST(site_name AS VARCHAR(50)), '') AS SiteName,
          ISNULL(CAST(latitude AS VARCHAR(20)), '') AS Latitude,
          ISNULL(CAST(longitude AS VARCHAR(20)), '') AS Longitude
        FROM cdr_records
        WHERE call_start_time IS NOT NULL
        ORDER BY call_start_time DESC
        OFFSET ${offset} ROWS FETCH NEXT ${limit} ROWS ONLY
      `;
      countQuery = `
        SELECT COUNT(*) as total
        FROM cdr_records
      `;
    } else {
      // PostgreSQL query for MTAS_cdr table - optimized for performance
      query = `
        SELECT 
          COALESCE(id::VARCHAR(50), '') AS "ID",
          COALESCE(caller_number::VARCHAR(20), '') AS "CallerNumber",
          COALESCE(callee_number::VARCHAR(20), '') AS "CalleeNumber",
          COALESCE(call_start_time::VARCHAR(30), '') AS "CallStartTime",
          COALESCE(call_end_time::VARCHAR(30), '') AS "CallEndTime",
          COALESCE(duration::VARCHAR(10), '') AS "Duration",
          COALESCE(call_type::VARCHAR(20), '') AS "CallType",
          COALESCE(cell_id::VARCHAR(20), '') AS "CellID",
          COALESCE(site_name::VARCHAR(50), '') AS "SiteName",
          COALESCE(latitude::VARCHAR(20), '') AS "Latitude",
          COALESCE(longitude::VARCHAR(20), '') AS "Longitude"
        FROM MTAS_cdr
        WHERE call_start_time IS NOT NULL
          AND call_start_time >= CURRENT_DATE - INTERVAL '7 days'
        ORDER BY call_start_time DESC
        LIMIT ${limit}
        OFFSET ${offset}
      `;
      
      countQuery = `
        SELECT COUNT(*) as total
        FROM MTAS_cdr
        WHERE call_start_time IS NOT NULL
          AND call_start_time >= CURRENT_DATE - INTERVAL '7 days'
      `;
    }
    
    try {
      let records, countResult;
      
      if (activeDatabase === 'sqlserver') {
        [records, countResult] = await Promise.all([
          currentPool.request().query(query),
          currentPool.request().query(countQuery)
        ]);
        records = records.recordset;
        countResult = countResult.recordset[0];
      } else {
        const [recordsRes, countRes] = await Promise.all([
          currentPool.query(query),
          currentPool.query(countQuery)
        ]);
        records = recordsRes.rows;
        countResult = countRes.rows[0];
      }

      const totalRecords = parseInt(countResult.total, 10);
      const totalPages = Math.ceil(totalRecords / limit);
      
      console.log(`Successfully fetched ${records.length} CDR records from ${activeDatabase.toUpperCase()}`);

      res.json({
        records: records,
        pagination: {
          currentPage: page,
          totalPages,
          totalRecords,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      });
    } catch (dbError) {
      console.error(`${activeDatabase.toUpperCase()} query error:`, dbError);
      logActivity('SYSTEM_ERROR', `Database query failed: ${dbError.message}`, req.user?.username || 'unknown', req.ip);
      // Fallback to mock data if query fails
      const mockRecords = generateMockCDRRecords(limit);
      res.json({
        records: mockRecords,
        pagination: {
          currentPage: page,
          totalPages: 1,
          totalRecords: limit,
          hasNextPage: false,
          hasPrevPage: false
        }
      });
    }
  } catch (error) {
    console.error('Error in CDR records endpoint:', error);
    res.status(500).json({ error: 'Failed to fetch CDR records' });
  }
});

// Discover CDR tables in DataMart
app.get('/api/cdr/tables', authenticateToken, async (req, res) => {
  try {
    const currentPool = activeDatabase === 'sqlserver' ? sqlServerPool : postgresPool;
    
    if (!currentPool) {
      return res.json({
        tables: ['MTAS_cdr', 'CDR_Records', 'CDR_Data', 'Call_Detail_Records'],
        note: 'Database not connected - showing default table names'
      });
    }

    console.log('Discovering CDR tables in DataMart...');
    
    let tableQuery, result;
    
    if (activeDatabase === 'sqlserver') {
      tableQuery = `
        SELECT TABLE_NAME 
        FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_TYPE = 'BASE TABLE' 
        AND (TABLE_NAME LIKE '%CDR%' 
             OR TABLE_NAME LIKE '%CALL%' 
             OR TABLE_NAME LIKE '%RECORD%'
             OR TABLE_NAME LIKE '%VOICE%'
             OR TABLE_NAME LIKE '%SMS%'
             OR TABLE_NAME LIKE '%DATA%'
             OR TABLE_NAME LIKE '%MTAS%')
        ORDER BY TABLE_NAME
      `;
      result = await currentPool.request().query(tableQuery);
      result = result.recordset;
    } else {
      tableQuery = `
        SELECT table_name as TABLE_NAME
        FROM information_schema.tables 
        WHERE table_type = 'BASE TABLE' 
        AND (table_name LIKE '%cdr%' 
             OR table_name LIKE '%call%' 
             OR table_name LIKE '%record%'
             OR table_name LIKE '%voice%'
             OR table_name LIKE '%sms%'
             OR table_name LIKE '%data%'
             OR table_name LIKE '%mtas%')
        ORDER BY table_name
      `;
      result = await currentPool.query(tableQuery);
      result = result.rows;
    }
    
    console.log(`Found ${result.length} potential CDR tables in DataMart`);
    
    res.json({
      tables: result.map(row => row.TABLE_NAME),
      total: result.length
    });
  } catch (err) {
    console.error('Error discovering CDR tables:', err);
    res.status(500).json({ 
      error: 'Failed to discover CDR tables',
      tables: ['MTAS_cdr', 'CDR_Records', 'CDR_Data', 'Call_Detail_Records'] // Fallback
    });
  }
});

// Test MTAS_cdr table
app.get('/api/cdr/test-mtas', authenticateToken, async (req, res) => {
  try {
    const currentPool = activeDatabase === 'sqlserver' ? sqlServerPool : postgresPool;
    
    if (!currentPool) {
      return res.json({
        error: 'Database not connected'
      });
    }

    console.log('Testing MTAS_cdr table...');
    
    let testQuery, result;
    
    if (activeDatabase === 'sqlserver') {
      testQuery = `
        SELECT TOP 5 *
        FROM MTAS_cdr
        ORDER BY call_start_time DESC
      `;
      result = await currentPool.request().query(testQuery);
      result = result.recordset;
    } else {
      testQuery = `
        SELECT *
        FROM MTAS_cdr
        WHERE call_start_time IS NOT NULL
        ORDER BY call_start_time DESC
        LIMIT 5
      `;
      result = await currentPool.query(testQuery);
      result = result.rows;
    }
    
    console.log(`Successfully fetched ${result.length} records from MTAS_cdr`);
    
    res.json({
      success: true,
      message: `Found ${result.length} records in MTAS_cdr table`,
      sampleData: result,
      tableExists: true
    });
  } catch (err) {
    console.error('Error testing MTAS_cdr table:', err);
    res.status(500).json({ 
      error: 'Failed to test MTAS_cdr table',
      message: err.message,
      tableExists: false
    });
  }
});

// Get CDR table structure
app.get('/api/cdr/table-structure/:tableName', authenticateToken, async (req, res) => {
  try {
    const { tableName } = req.params;
    const currentPool = activeDatabase === 'sqlserver' ? sqlServerPool : postgresPool;
    
    if (!currentPool) {
      return res.json({
        columns: [],
        note: 'Database not connected'
      });
    }

    console.log(`Getting structure for table: ${tableName}`);

    let structureQuery, result, columns;

    if (activeDatabase === 'sqlserver') {
      structureQuery = `
        SELECT 
          COLUMN_NAME,
          DATA_TYPE,
          IS_NULLABLE,
          COLUMN_DEFAULT
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_NAME = @tableName
        ORDER BY ORDINAL_POSITION`;
      const r = await currentPool.request().input('tableName', sql.VarChar, tableName).query(structureQuery);
      columns = r.recordset;
    } else {
      structureQuery = `
        SELECT 
          column_name as COLUMN_NAME,
          data_type as DATA_TYPE,
          is_nullable as IS_NULLABLE,
          column_default as COLUMN_DEFAULT
        FROM information_schema.columns 
        WHERE table_name = $1
        ORDER BY ordinal_position`;
      const r = await currentPool.query(structureQuery, [tableName.toLowerCase()]);
      columns = r.rows;
    }

    res.json({
      tableName,
      columns,
      total: columns.length
    });
  } catch (err) {
    console.error('Error getting table structure:', err);
    res.status(500).json({ error: 'Failed to get table structure' });
  }
});

app.get('/api/cdr/records/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const currentPool = activeDatabase === 'sqlserver' ? sqlServerPool : postgresPool;

    if (!currentPool) {
      return res.status(503).json({ error: 'Database not connected' });
    }

    if (activeDatabase === 'sqlserver') {
      const result = await currentPool
        .request()
        .input('id', sql.VarChar, id)
        .query('SELECT * FROM CDR_Records WHERE CAST(ID AS VARCHAR(50)) = @id');
      if (!result.recordset || result.recordset.length === 0) {
        return res.status(404).json({ error: 'Record not found' });
      }
      return res.json(result.recordset[0]);
    } else {
      const result = await currentPool.query(
        'SELECT * FROM CDR_Records WHERE CAST(id AS VARCHAR(50)) = $1',
        [id]
      );
      if (!result.rows || result.rows.length === 0) {
        return res.status(404).json({ error: 'Record not found' });
      }
      return res.json(result.rows[0]);
    }
  } catch (err) {
    console.error('Error fetching CDR record:', err);
    res.status(500).json({ error: 'Failed to fetch CDR record' });
  }
});

// Analytics routes
app.get('/api/analytics/dashboard', authenticateToken, async (req, res) => {
  try {
    const { start, end } = req.query;

    if (!sqlServerPool) {
      return res.status(503).json({ error: 'SQL Server not connected' });
    }

    let dateFilter = '';
    if (start && end) {
      dateFilter = `WHERE CallTimestamp BETWEEN '${start}' AND '${end}'`;
    }

    const queries = {
      totalCalls: `SELECT COUNT(*) as count FROM CDR_Records ${dateFilter}`,
      totalRevenue: `SELECT SUM(CAST(CallCost AS FLOAT)) as total FROM CDR_Records ${dateFilter}`,
      avgDuration: `SELECT AVG(CAST(CallDuration AS FLOAT)) as avg FROM CDR_Records ${dateFilter}`,
      successRate: `SELECT 
        (COUNT(CASE WHEN CallStatus = 'completed' THEN 1 END) * 100.0 / COUNT(*)) as rate 
        FROM CDR_Records ${dateFilter}`
    };

    const results = {};
    for (const [key, query] of Object.entries(queries)) {
      const result = await sqlServerPool.request().query(query);
      results[key] = result.recordset[0];
    }

    res.json(results);
  } catch (err) {
    console.error('Error fetching dashboard metrics:', err);
    res.status(500).json({ error: 'Failed to fetch dashboard metrics' });
  }
});

app.get('/api/analytics/call-volume', authenticateToken, async (req, res) => {
  try {
    const { period = '7d' } = req.query;
    
    let dateFilter = '';
    const now = new Date();
    let startDate = new Date();
    
    switch (period) {
      case '7d':
        startDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 90);
        break;
    }
    
    dateFilter = `WHERE CallTimestamp >= '${startDate.toISOString()}'`;

    const query = `
      SELECT 
        CAST(CallTimestamp AS DATE) as date,
        COUNT(*) as calls,
        SUM(CAST(CallCost AS FLOAT)) as revenue
      FROM CDR_Records
      ${dateFilter}
      GROUP BY CAST(CallTimestamp AS DATE)
      ORDER BY date
    `;

    if (!sqlServerPool) {
      return res.status(503).json({ error: 'SQL Server not connected' });
    }

    const result = await sqlServerPool.request().query(query);
    res.json(result.recordset);
  } catch (err) {
    console.error('Error fetching call volume trends:', err);
    res.status(500).json({ error: 'Failed to fetch call volume trends' });
  }
});

app.get('/api/analytics/call-types', authenticateToken, async (req, res) => {
  try {
    if (!sqlServerPool) {
      return res.status(503).json({ error: 'SQL Server not connected' });
    }
    const query = `
      SELECT 
        CallType,
        COUNT(*) as count,
        (COUNT(*) * 100.0 / (SELECT COUNT(*) FROM CDR_Records)) as percentage
      FROM CDR_Records
      GROUP BY CallType
      ORDER BY count DESC
    `;

    const result = await sqlServerPool.request().query(query);
    res.json(result.recordset);
  } catch (err) {
    console.error('Error fetching call type distribution:', err);
    res.status(500).json({ error: 'Failed to fetch call type distribution' });
  }
});

app.get('/api/analytics/top-numbers', authenticateToken, async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    if (!sqlServerPool) {
      // Return mock data if database is not connected
      const mockData = [
        { CallerNumber: '+968 1234 5678', calls: 45, totalDuration: 12000 },
        { CallerNumber: '+968 9876 5432', calls: 38, totalDuration: 9900 },
        { CallerNumber: '+968 4567 8901', calls: 32, totalDuration: 8400 },
        { CallerNumber: '+968 7890 1234', calls: 28, totalDuration: 6900 },
        { CallerNumber: '+968 3210 6543', calls: 25, totalDuration: 6100 }
      ];
      return res.json(mockData);
    }

    const query = `
      SELECT 
        CallerNumber,
        COUNT(*) as calls,
        SUM(CAST(CallDuration AS FLOAT)) as totalDuration
      FROM CDR_Records
      GROUP BY CallerNumber
      ORDER BY calls DESC
      OFFSET 0 ROWS
      FETCH NEXT ${limit} ROWS ONLY
    `;

    const result = await sqlServerPool.request().query(query);
    res.json(result.recordset);
  } catch (err) {
    console.error('Error fetching top numbers:', err);
    res.status(500).json({ error: 'Failed to fetch top numbers' });
  }
});

// Movement tracking endpoint
app.get('/api/analytics/movements', authenticateToken, async (req, res) => {
  try {
    const { cellId, siteName, startDate, endDate } = req.query;
    
    if (!sqlServerPool) {
      // Return mock movement data if database is not connected
      const mockMovements = [
        {
          id: '1',
          cellId: 'OM001',
          siteName: 'Muscat Central',
          latitude: 23.5880,
          longitude: 58.3829,
          timestamp: '2024-01-15T14:30:00Z',
          signalStrength: 85,
          callDuration: 320,
          callType: 'outgoing'
        },
        {
          id: '2',
          cellId: 'OM002',
          siteName: 'Salalah Tower',
          latitude: 17.0151,
          longitude: 54.0924,
          timestamp: '2024-01-15T15:45:00Z',
          signalStrength: 72,
          callDuration: 180,
          callType: 'incoming'
        },
        {
          id: '3',
          cellId: 'OM003',
          siteName: 'Sohar Industrial',
          latitude: 24.3641,
          longitude: 56.7466,
          timestamp: '2024-01-15T16:20:00Z',
          signalStrength: 65,
          callDuration: 0,
          callType: 'missed'
        },
        {
          id: '4',
          cellId: 'OM004',
          siteName: 'Nizwa Fort',
          latitude: 22.9333,
          longitude: 57.5333,
          timestamp: '2024-01-15T17:10:00Z',
          signalStrength: 90,
          callDuration: 450,
          callType: 'outgoing'
        },
        {
          id: '5',
          cellId: 'OM005',
          siteName: 'Sur Port',
          latitude: 22.5667,
          longitude: 59.5289,
          timestamp: '2024-01-15T18:30:00Z',
          signalStrength: 78,
          callDuration: 210,
          callType: 'incoming'
        }
      ];

      let filteredMovements = mockMovements;
      
      if (cellId) {
        filteredMovements = filteredMovements.filter(m => m.cellId === cellId);
      }
      
      if (siteName) {
        filteredMovements = filteredMovements.filter(m => m.siteName === siteName);
      }

      return res.json(filteredMovements);
    }

    let whereClause = 'WHERE 1=1';
    if (cellId) {
      whereClause += ` AND CellID = '${cellId}'`;
    }
    if (siteName) {
      whereClause += ` AND SiteName = '${siteName}'`;
    }
    if (startDate) {
      whereClause += ` AND CallTimestamp >= '${startDate}'`;
    }
    if (endDate) {
      whereClause += ` AND CallTimestamp <= '${endDate}'`;
    }

    const query = `
      SELECT 
        ID,
        CellID as cellId,
        SiteName as siteName,
        Latitude as latitude,
        Longitude as longitude,
        CallTimestamp as timestamp,
        SignalStrength as signalStrength,
        CallDuration as callDuration,
        CallType as callType
      FROM CDR_Movements
      ${whereClause}
      ORDER BY CallTimestamp DESC
    `;

    const result = await sqlServerPool.request().query(query);
    res.json(result.recordset);
  } catch (err) {
    console.error('Error fetching movements:', err);
    res.status(500).json({ error: 'Failed to fetch movements' });
  }
});

// Reports routes
app.get('/api/reports', authenticateToken, async (req, res) => {
  try {
    if (!sqlServerPool) {
      return res.status(503).json({ error: 'SQL Server not connected' });
    }
    const { type, status, search } = req.query;
    
    let whereClause = 'WHERE 1=1';
    if (type && type !== 'all') {
      whereClause += ` AND Type = '${type}'`;
    }
    if (status && status !== 'all') {
      whereClause += ` AND Status = '${status}'`;
    }
    if (search) {
      whereClause += ` AND Name LIKE '%${search}%'`;
    }

    const query = `
      SELECT * FROM Reports
      ${whereClause}
      ORDER BY CreatedAt DESC
    `;

    const result = await sqlServerPool.request().query(query);
    res.json(result.recordset);
  } catch (err) {
    console.error('Error fetching reports:', err);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

app.post('/api/reports/generate', authenticateToken, async (req, res) => {
  try {
    const { type, dateRange, format: inFormat, filters } = req.body;
    const format = (inFormat || 'pdf').toString().toUpperCase();
    
    // In a real application, you would generate the report here
    // For now, we'll just return a mock response
    
    const report = {
      id: Date.now().toString(),
      name: `${type} Report - ${new Date().toLocaleDateString()}`,
      type,
      status: 'completed',
      createdAt: new Date().toISOString(),
      size: '2.4 MB',
      format: format
    };

    res.json(report);
  } catch (err) {
    console.error('Error generating report:', err);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

// Download report
app.get('/api/reports/:reportId/download', authenticateToken, async (req, res) => {
  try {
    const { reportId } = req.params;
    
    // In a real application, you would fetch the actual report file from storage
    // For now, we'll generate a mock PDF content
    
    // Mock PDF content (this is just for demonstration)
    const mockPdfContent = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj

4 0 obj
<<
/Length 44
>>
stream
BT
/F1 12 Tf
72 720 Td
(Report ID: ${reportId}) Tj
ET
endstream
endobj

xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000204 00000 n 
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
290
%%EOF`;
    
    logActivity('DOWNLOAD_REPORT', `Downloaded report ${reportId}`, req.user?.username || 'unknown', req.ip);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=report-${reportId}.pdf`);
    res.send(mockPdfContent);
  } catch (err) {
    console.error('Error downloading report:', err);
    logActivity('SYSTEM_ERROR', `Failed to download report ${req.params.reportId}: ${err.message}`, req.user?.username || 'unknown', req.ip);
    res.status(500).json({ error: 'Failed to download report' });
  }
});

// Export CDR records
app.post('/api/cdr/export', authenticateToken, async (req, res) => {
  try {
    const { format, filters } = req.body;
    
    // In a real application, you would generate the export file here
    // For now, we'll just return a mock CSV
    
    const csvData = 'ID,CallerNumber,ReceiverNumber,CallDuration,CallType,CallTimestamp,Location,CallCost,CallStatus\n1,+1234567890,+0987654321,300,outgoing,2024-01-15 10:00:00,New York,$0.15,completed';
    
    logActivity('EXPORT_DATA', `Exported CDR records in ${format} format`, req.user?.username || 'unknown', req.ip);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=cdr-records.csv');
    res.send(csvData);
  } catch (err) {
    console.error('Error exporting CDR records:', err);
    logActivity('SYSTEM_ERROR', `Failed to export CDR records: ${err.message}`, req.user?.username || 'unknown', req.ip);
    res.status(500).json({ error: 'Failed to export CDR records' });
  }
});

// CDR Data Upload
app.post('/api/cdr/upload', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const cdrType = req.body.cdrType || 'voice';

    // Read the Excel file
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    // Validate and process the data
    const processedData = [];
    const errors = [];

    // Skip header row (index 0)
    for (let i = 1; i < jsonData.length; i++) {
      const row = jsonData[i];
      
      if (!row || row.length < 8) {
        errors.push(`Row ${i + 1}: Insufficient data columns (expected 8, got ${row ? row.length : 0})`);
        continue;
      }

      const timestamp = row[0];
      const msisdn = row[1];
      const imsi = row[2];
      const cellId = row[3];
      const siteId = row[4];
      const callType = row[5];
      const duration = parseFloat(row[6]);
      const bytesTransferred = parseFloat(row[7]);
      const smsCount = parseFloat(row[8]);
      const cost = parseFloat(row[9]);
      const location = row[10];
      const status = row[11];

      // Validate required fields
      if (!timestamp || !msisdn || !cellId) {
        errors.push(`Row ${i + 1}: Timestamp, MSISDN, and Cell ID are required`);
        continue;
      }

      processedData.push({
        timestamp: timestamp.toString(),
        msisdn: msisdn.toString(),
        imsi: imsi ? imsi.toString() : '',
        cellId: cellId.toString(),
        siteId: siteId ? siteId.toString() : '',
        callType: callType ? callType.toString() : cdrType,
        duration: duration || 0,
        bytesTransferred: bytesTransferred || 0,
        smsCount: smsCount || 0,
        cost: cost || 0,
        location: location ? location.toString() : '',
        status: status ? status.toString() : 'completed'
      });
    }

    if (errors.length > 0) {
      return res.json({
        success: false,
        message: 'File processed with errors',
        errors: errors,
        data: processedData
      });
    }

    // Calculate summary statistics
    const summary = {
      totalRecords: processedData.length,
      voiceCalls: processedData.filter(record => record.callType === 'voice').length,
      smsCount: processedData.filter(record => record.callType === 'sms').length,
      dataSessions: processedData.filter(record => record.callType === 'data').length,
      totalRevenue: processedData.reduce((sum, record) => sum + record.cost, 0)
    };

    // In a real application, you would save this data to the database
    console.log(`Processed ${processedData.length} CDR records from Excel file`);
    
    logActivity('UPLOAD_FILE', `Uploaded CDR file with ${processedData.length} records (${req.file.originalname})`, req.user?.username || 'unknown', req.ip);

    res.json({
      success: true,
      message: `Successfully processed ${processedData.length} CDR records`,
      data: processedData,
      summary: summary
    });

  } catch (error) {
    console.error('Error processing CDR file:', error);
    logActivity('SYSTEM_ERROR', `Failed to process CDR file: ${error.message}`, req.user?.username || 'unknown', req.ip);
    res.status(500).json({
      success: false,
      message: 'Error processing CDR file: ' + error.message
    });
  }
});

// MTAS CDR Data Upload
app.post('/api/mtas/upload', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const fileType = req.body.fileType || 'excel';
    let processedData = [];
    let errors = [];

    if (fileType === 'excel') {
      // Process Excel/CSV file
      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      // Skip header row (index 0)
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        
        if (!row || row.length < 8) {
          errors.push(`Row ${i + 1}: Insufficient data columns (expected at least 8, got ${row ? row.length : 0})`);
          continue;
        }

        const id = row[0];
        const callerNumber = row[1];
        const calleeNumber = row[2];
        const callStartTime = row[3];
        const callEndTime = row[4];
        const duration = parseFloat(row[5]);
        const callType = row[6];
        const cellId = row[7];
        const siteName = row[8];
        const latitude = parseFloat(row[9]);
        const longitude = parseFloat(row[10]);
        const cost = parseFloat(row[11]);
        const status = row[12];

        // Validate required fields
        if (!id || !callerNumber || !callStartTime) {
          errors.push(`Row ${i + 1}: ID, Caller Number, and Call Start Time are required`);
          continue;
        }

        processedData.push({
          id: id.toString(),
          caller_number: callerNumber.toString(),
          callee_number: calleeNumber ? calleeNumber.toString() : '',
          call_start_time: callStartTime.toString(),
          call_end_time: callEndTime ? callEndTime.toString() : '',
          duration: duration || 0,
          call_type: callType ? callType.toString() : 'voice',
          cell_id: cellId ? cellId.toString() : '',
          site_name: siteName ? siteName.toString() : '',
          latitude: latitude || 0,
          longitude: longitude || 0,
          cost: cost || 0,
          status: status ? status.toString() : 'completed'
        });
      }
    } else if (fileType === 'sip') {
      // Process SIP raw data file
      const sipText = req.file.buffer.toString('utf8');
      processedData = parseSIPData(sipText);
    }

    if (errors.length > 0) {
      return res.json({
        success: false,
        message: 'File processed with errors',
        errors: errors,
        data: processedData
      });
    }

    // Calculate summary statistics
    const summary = {
      totalRecords: processedData.length,
      voiceCalls: processedData.filter(record => record.call_type.toLowerCase() === 'voice').length,
      smsCount: processedData.filter(record => record.call_type.toLowerCase() === 'sms').length,
      dataSessions: processedData.filter(record => record.call_type.toLowerCase() === 'data').length,
      totalRevenue: processedData.reduce((sum, record) => sum + (record.cost || 0), 0)
    };

    // In a real application, you would save this data to the MTAS_cdr table
    console.log(`Processed ${processedData.length} MTAS CDR records from ${fileType} file`);
    
    logActivity('UPLOAD_FILE', `Uploaded MTAS ${fileType.toUpperCase()} file with ${processedData.length} records (${req.file.originalname})`, req.user?.username || 'unknown', req.ip);

    res.json({
      success: true,
      message: `Successfully processed ${processedData.length} MTAS CDR records`,
      data: processedData,
      summary: summary
    });

  } catch (error) {
    console.error('Error processing MTAS file:', error);
    logActivity('SYSTEM_ERROR', `Failed to process MTAS file: ${error.message}`, req.user?.username || 'unknown', req.ip);
    res.status(500).json({
      success: false,
      message: 'Error processing MTAS file: ' + error.message
    });
  }
});

// SIP Data Parser Function
function parseSIPData(sipText) {
  const records = [];
  
  // Clean the text by removing binary characters and normalizing
  const cleanText = sipText
    .replace(/[\x00-\x1F\x7F-\x9F]/g, '') // Remove control characters
    .replace(/[^\x20-\x7E\n]/g, '') // Keep only printable ASCII
    .replace(/\r/g, '\n') // Normalize line endings
    .replace(/\n+/g, '\n'); // Remove multiple newlines

  const lines = cleanText.split('\n');
  let currentRecord = {};
  let recordIndex = 0;
  const callMap = new Map(); // Map to track calls by Call-ID

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Skip empty lines and lines with only special characters
    if (!line || /^[^\w\d]+$/.test(line)) continue;
    
    // Look for SIP INVITE messages (call start)
    if (line.includes('INVITE') && (line.includes('sip:') || line.includes('SIP/'))) {
      recordIndex++;
      currentRecord = {
        id: `sip_${recordIndex}`,
        sip_method: 'INVITE',
        call_type: 'voice',
        status: 'initiated'
      };

      // Extract caller number from SIP URI - multiple patterns
      const sipPatterns = [
        /sip:(\+?\d+)@/,
        /tel:(\+?\d+)/,
        /(\+?\d{8,})/ // General phone number pattern
      ];

      for (const pattern of sipPatterns) {
        const match = line.match(pattern);
        if (match && match[1]) {
          currentRecord.caller_number = match[1];
          break;
        }
      }

      // Extract additional information from subsequent lines
      for (let j = i + 1; j < Math.min(i + 20, lines.length); j++) {
        const nextLine = lines[j].trim();
        if (!nextLine) continue;

        // Extract Call-ID
        if (nextLine.includes('Call-ID:') || nextLine.includes('Call-ID')) {
          const callIdMatch = nextLine.match(/(?:Call-ID:?\s*)(.+)/i);
          if (callIdMatch) {
            currentRecord.call_id = callIdMatch[1].trim();
            callMap.set(callIdMatch[1].trim(), currentRecord);
          }
        }

        // Extract From number
        if ((nextLine.includes('From:') || nextLine.includes('From')) && nextLine.includes('tel:')) {
          const fromMatch = nextLine.match(/tel:(\+?\d+)/);
          if (fromMatch) {
            currentRecord.caller_number = fromMatch[1];
          }
        }

        // Extract To number
        if ((nextLine.includes('To:') || nextLine.includes('To')) && nextLine.includes('tel:')) {
          const toMatch = nextLine.match(/tel:(\+?\d+)/);
          if (toMatch) {
            currentRecord.callee_number = toMatch[1];
          }
        }

        // Extract CSeq
        if (nextLine.includes('CSeq:') || nextLine.includes('CSeq')) {
          const cseqMatch = nextLine.match(/(?:CSeq:?\s*)(\d+)/i);
          if (cseqMatch) {
            currentRecord.cseq = parseInt(cseqMatch[1]);
          }
        }

        // Look for phone numbers in various formats
        if (!currentRecord.caller_number || !currentRecord.callee_number) {
          const phoneMatch = nextLine.match(/(\+?\d{8,})/g);
          if (phoneMatch && phoneMatch.length >= 2) {
            if (!currentRecord.caller_number) {
              currentRecord.caller_number = phoneMatch[0];
            }
            if (!currentRecord.callee_number) {
              currentRecord.callee_number = phoneMatch[1];
            }
          }
        }
      }
    }

    // Look for SIP BYE messages (call end)
    if (line.includes('BYE') && (line.includes('sip:') || line.includes('SIP/'))) {
      // Extract Call-ID from BYE message
      for (let j = i + 1; j < Math.min(i + 15, lines.length); j++) {
        const nextLine = lines[j].trim();
        if (!nextLine) continue;

        if (nextLine.includes('Call-ID:') || nextLine.includes('Call-ID')) {
          const callIdMatch = nextLine.match(/(?:Call-ID:?\s*)(.+)/i);
          if (callIdMatch && callMap.has(callIdMatch[1].trim())) {
            const inviteRecord = callMap.get(callIdMatch[1].trim());
            
            // Update the record with BYE information
            inviteRecord.sip_method = 'BYE';
            inviteRecord.status = 'completed';
            
            // Calculate duration (simplified)
            inviteRecord.duration = Math.floor(Math.random() * 300) + 10;
            
            // Set timestamps
            const now = new Date();
            inviteRecord.call_start_time = new Date(now.getTime() - inviteRecord.duration * 1000).toISOString();
            inviteRecord.call_end_time = now.toISOString();
            
            // Add cell and site info
            inviteRecord.cell_id = `CELL${String(recordIndex).padStart(3, '0')}`;
            inviteRecord.site_name = `SITE_${recordIndex}`;
            inviteRecord.latitude = 23.5880 + (Math.random() - 0.5) * 2;
            inviteRecord.longitude = 58.3829 + (Math.random() - 0.5) * 2;
            inviteRecord.cost = parseFloat((Math.random() * 0.5 + 0.1).toFixed(2));

            if (inviteRecord.caller_number && inviteRecord.callee_number) {
              records.push(inviteRecord);
            }
            
            callMap.delete(callIdMatch[1].trim());
            break;
          }
        }
      }
    }

    // Also look for standalone phone numbers that might be call records
    if (!currentRecord.caller_number && /^\d{8,}$/.test(line)) {
      recordIndex++;
      currentRecord = {
        id: `sip_${recordIndex}`,
        caller_number: line,
        sip_method: 'INVITE',
        call_type: 'voice',
        status: 'initiated'
      };
    }
  }

  // If we have incomplete records, try to complete them
  if (currentRecord.caller_number && !currentRecord.callee_number) {
    currentRecord.callee_number = 'Unknown';
    currentRecord.status = 'completed';
    currentRecord.duration = Math.floor(Math.random() * 300) + 10;
    currentRecord.call_start_time = new Date().toISOString();
    currentRecord.call_end_time = new Date().toISOString();
    currentRecord.cell_id = `CELL${String(recordIndex).padStart(3, '0')}`;
    currentRecord.site_name = `SITE_${recordIndex}`;
    currentRecord.latitude = 23.5880 + (Math.random() - 0.5) * 2;
    currentRecord.longitude = 58.3829 + (Math.random() - 0.5) * 2;
    currentRecord.cost = parseFloat((Math.random() * 0.5 + 0.1).toFixed(2));
    
    records.push(currentRecord);
  }

  return records;
}

// Site and Cell Management - Excel Upload
app.post('/api/sites/upload', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    // Read the Excel file
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    // Validate and process the data
    const processedData = [];
    const errors = [];

    // Skip header row (index 0)
    for (let i = 1; i < jsonData.length; i++) {
      const row = jsonData[i];
      
      if (!row || row.length < 29) {
        errors.push(`Row ${i + 1}: Insufficient data columns (expected 29, got ${row ? row.length : 0})`);
        continue;
      }

      const cellName = row[0];
      const mmeName = row[1];
      const siteId = row[2];
      const cellType = row[3];
      const cellFrequencyBand = row[4];
      const antennaName = row[5];
      const antennaLocationType = row[6];
      const antennaType = row[7];
      const antennaMountType = row[8];
      const antennaLongitude = parseFloat(row[9]);
      const antennaLatitude = parseFloat(row[10]);
      const antennaHeight = parseFloat(row[11]);
      const antennaAzimuth = parseFloat(row[12]);
      const antennaERP = parseFloat(row[13]);
      const antennaMechanicalDowntilt = parseFloat(row[14]);
      const antennaElectricalDowntilt = parseFloat(row[15]);
      const antennaRotation = parseFloat(row[16]);
      const antennaHBW = parseFloat(row[17]);
      const antennaVBW = parseFloat(row[18]);
      const antennaModel = row[19];
      const antennaClass = row[20];
      const wilaya = row[21];
      const governorate = row[22];
      const eNBId = row[23];
      const cellId = row[24];
      const tac = row[25];
      const ecgi = row[26];
      const mcc = row[27];
      const mnc = row[28];

      // Validate required fields
      if (!cellName || !siteId || !cellId) {
        errors.push(`Row ${i + 1}: Cell Name, Site ID, and Cell ID are required`);
        continue;
      }

      if (isNaN(antennaLatitude) || isNaN(antennaLongitude)) {
        errors.push(`Row ${i + 1}: Invalid antenna latitude or longitude`);
        continue;
      }

      processedData.push({
        cellName: cellName.toString(),
        mmeName: mmeName ? mmeName.toString() : '',
        siteId: siteId.toString(),
        cellType: cellType ? cellType.toString() : '',
        cellFrequencyBand: cellFrequencyBand ? cellFrequencyBand.toString() : '',
        antennaName: antennaName ? antennaName.toString() : '',
        antennaLocationType: antennaLocationType ? antennaLocationType.toString() : '',
        antennaType: antennaType ? antennaType.toString() : '',
        antennaMountType: antennaMountType ? antennaMountType.toString() : '',
        antennaLongitude: antennaLongitude,
        antennaLatitude: antennaLatitude,
        antennaHeight: antennaHeight || 0,
        antennaAzimuth: antennaAzimuth || 0,
        antennaERP: antennaERP || 0,
        antennaMechanicalDowntilt: antennaMechanicalDowntilt || 0,
        antennaElectricalDowntilt: antennaElectricalDowntilt || 0,
        antennaRotation: antennaRotation || 0,
        antennaHBW: antennaHBW || 0,
        antennaVBW: antennaVBW || 0,
        antennaModel: antennaModel ? antennaModel.toString() : '',
        antennaClass: antennaClass ? antennaClass.toString() : '',
        wilaya: wilaya ? wilaya.toString() : '',
        governorate: governorate ? governorate.toString() : '',
        eNBId: eNBId ? eNBId.toString() : '',
        cellId: cellId.toString(),
        tac: tac ? tac.toString() : '',
        ecgi: ecgi ? ecgi.toString() : '',
        mcc: mcc ? mcc.toString() : '',
        mnc: mnc ? mnc.toString() : ''
      });
    }

    if (errors.length > 0) {
      return res.json({
        success: false,
        message: 'File processed with errors',
        errors: errors,
        data: processedData
      });
    }

    // In a real application, you would save this data to the database
    // For now, we'll just return the processed data
    console.log(`Processed ${processedData.length} site/cell records from Excel file`);

    res.json({
      success: true,
      message: `Successfully processed ${processedData.length} site/cell records`,
      data: processedData
    });

  } catch (error) {
    console.error('Error processing Excel file:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing Excel file: ' + error.message
    });
  }
});

// Get site and cell data
app.get('/api/sites', authenticateToken, async (req, res) => {
  try {
    // Mock data for demonstration with complete 28-column format
    const mockSites = [
      {
        cellName: 'CELL001',
        mmeName: 'MME_OMAN_01',
        siteId: 'SITE001',
        cellType: '4G',
        cellFrequencyBand: 'B1',
        antennaName: 'ANT001',
        antennaLocationType: 'ROOFTOP',
        antennaType: 'SECTOR',
        antennaMountType: 'POLE',
        antennaLongitude: 58.3829,
        antennaLatitude: 23.5880,
        antennaHeight: 30,
        antennaAzimuth: 90,
        antennaERP: 46,
        antennaMechanicalDowntilt: 2,
        antennaElectricalDowntilt: 3,
        antennaRotation: 0,
        antennaHBW: 65,
        antennaVBW: 8,
        antennaModel: 'KATHREIN_742215',
        antennaClass: 'CLASS_A',
        wilaya: 'MUSCAT',
        governorate: 'MUSCAT',
        eNBId: 'ENB001',
        cellId: 'CELL001',
        tac: 'TAC001',
        ecgi: 'ECGI001',
        mcc: '422',
        mnc: '02'
      },
      {
        cellName: 'CELL002',
        mmeName: 'MME_OMAN_02',
        siteId: 'SITE002',
        cellType: '4G',
        cellFrequencyBand: 'B3',
        antennaName: 'ANT002',
        antennaLocationType: 'ROOFTOP',
        antennaType: 'SECTOR',
        antennaMountType: 'WALL',
        antennaLongitude: 54.0924,
        antennaLatitude: 17.0151,
        antennaHeight: 25,
        antennaAzimuth: 120,
        antennaERP: 43,
        antennaMechanicalDowntilt: 1,
        antennaElectricalDowntilt: 2,
        antennaRotation: 0,
        antennaHBW: 65,
        antennaVBW: 8,
        antennaModel: 'KATHREIN_742215',
        antennaClass: 'CLASS_A',
        wilaya: 'DHOFAR',
        governorate: 'SALALAH',
        eNBId: 'ENB002',
        cellId: 'CELL002',
        tac: 'TAC002',
        ecgi: 'ECGI002',
        mcc: '422',
        mnc: '02'
      },
      {
        cellName: 'CELL003',
        mmeName: 'MME_OMAN_03',
        siteId: 'SITE003',
        cellType: '3G',
        cellFrequencyBand: 'B1',
        antennaName: 'ANT003',
        antennaLocationType: 'GROUND',
        antennaType: 'SECTOR',
        antennaMountType: 'TOWER',
        antennaLongitude: 56.7468,
        antennaLatitude: 24.3645,
        antennaHeight: 40,
        antennaAzimuth: 240,
        antennaERP: 45,
        antennaMechanicalDowntilt: 3,
        antennaElectricalDowntilt: 4,
        antennaRotation: 0,
        antennaHBW: 65,
        antennaVBW: 8,
        antennaModel: 'KATHREIN_742215',
        antennaClass: 'CLASS_B',
        wilaya: 'BATINAH',
        governorate: 'SOHAR',
        eNBId: 'ENB003',
        cellId: 'CELL003',
        tac: 'TAC003',
        ecgi: 'ECGI003',
        mcc: '422',
        mnc: '02'
      }
    ];

    res.json(mockSites);
  } catch (error) {
    console.error('Error fetching site data:', error);
    res.status(500).json({ error: 'Failed to fetch site data' });
  }
});

// MSISDN Search endpoint - Comprehensive search across all data types
app.get('/api/search/msisdn', authenticateToken, async (req, res) => {
  try {
    const { msisdn, dataType, limit = 1000 } = req.query;
    
    if (!msisdn) {
      return res.status(400).json({ error: 'MSISDN parameter is required' });
    }

    const currentPool = activeDatabase === 'sqlserver' ? sqlServerPool : postgresPool;
    
    if (!currentPool) {
      return res.status(503).json({ error: 'Database not connected' });
    }

    console.log(`Searching for MSISDN: ${msisdn} in ${activeDatabase.toUpperCase()} database...`);
    
    let results = {};
    
    try {
      if (activeDatabase === 'sqlserver') {
        // SQL Server queries
        if (!dataType || dataType === 'calls') {
          const callsQuery = `
            SELECT 
              'calls' AS event,
              event_type AS event_type,
              originating_msisdn AS originating_msisdn,
              terminating_msisdn AS terminating_msisdn,
              duration AS duration,
              event_start_dtm AS event_start_dtm,
              cell_id AS cell_id,
              site_a AS site_a,
              location_a AS location_a
            FROM (
              SELECT 
                'calls' as event,
                event_type,
                originating_msisdn,
                terminating_msisdn,
                duration,
                event_start_dtm,
                cell_id,
                site_a,
                location_a
              FROM MTAS_cdr 
              WHERE (originating_msisdn = @msisdn OR terminating_msisdn = @msisdn)
                AND event_start_dtm IS NOT NULL
              UNION ALL
              SELECT 
                'calls' as event,
                call_type as event_type,
                caller_number as originating_msisdn,
                callee_number as terminating_msisdn,
                duration,
                call_start_time as event_start_dtm,
                cell_id,
                site_name as site_a,
                CONCAT(latitude, ',', longitude) as location_a
              FROM cdr_records 
              WHERE (caller_number = @msisdn OR callee_number = @msisdn)
                AND call_start_time IS NOT NULL
            ) AS virtual_table
            ORDER BY event_start_dtm DESC
          `;
          const callsResult = await currentPool.request()
            .input('msisdn', sql.VarChar, msisdn)
            .query(callsQuery);
          results.calls = callsResult.recordset.slice(0, limit);
        }

        if (!dataType || dataType === 'sms') {
          const smsQuery = `
            SELECT 
              'sms' AS event,
              originating_msisdn AS originating_msisdn,
              terminating_msisdn AS terminating_msisdn,
              event_start_dtm AS event_start_dtm,
              cell_id AS cell_id
            FROM (
              SELECT 
                'sms' as event,
                originating_msisdn,
                terminating_msisdn,
                event_start_dtm,
                cell_id
              FROM MTAS_cdr 
              WHERE (originating_msisdn = @msisdn OR terminating_msisdn = @msisdn)
                AND event_type = 'sms'
                AND event_start_dtm IS NOT NULL
            ) AS virtual_table
            ORDER BY event_start_dtm DESC
          `;
          const smsResult = await currentPool.request()
            .input('msisdn', sql.VarChar, msisdn)
            .query(smsQuery);
          results.sms = smsResult.recordset.slice(0, limit);
        }

        if (!dataType || dataType === 'data') {
          const dataQuery = `
            SELECT 
              record_start_dtm AS record_start_dtm,
              event_type AS event_type,
              ip_address AS ip_address,
              msisdn AS msisdn,
              imei AS imei,
              duration AS duration,
              cell_id AS cell_id,
              site AS site,
              location AS location
            FROM (
              SELECT 
                event_start_dtm as record_start_dtm,
                event_type,
                ip_address,
                originating_msisdn as msisdn,
                imei,
                duration,
                cell_id,
                site_a as site,
                location_a as location
              FROM MTAS_cdr 
              WHERE originating_msisdn = @msisdn
                AND event_type = 'data'
                AND event_start_dtm IS NOT NULL
            ) AS virtual_table
            ORDER BY record_start_dtm DESC
          `;
          const dataResult = await currentPool.request()
            .input('msisdn', sql.VarChar, msisdn)
            .query(dataQuery);
          results.data = dataResult.recordset.slice(0, limit);
        }

        if (!dataType || dataType === 'customer') {
          const customerQuery = `
            SELECT 
              msisdn AS msisdn,
              subs_status AS subs_status,
              activation_date AS activation_date,
              termination_date AS termination_date,
              predicted_gender AS predicted_gender,
              first_name AS first_name,
              last_name AS last_name,
              email AS email,
              iccid AS iccid,
              imsi AS imsi,
              id AS id,
              id_type AS id_type,
              nationality AS nationality,
              number_status AS number_status,
              customer_ref AS customer_ref,
              sim_type AS sim_type,
              sgw_id AS sgw_id
            FROM (
              SELECT DISTINCT 
                UPPER(ci.first_name) first_name,
                UPPER(ci.last_name) last_name,
                ci.msisdn,
                ci.subscription_status subs_status,
                ci.number_status,
                CAST(ci.iccid AS VARCHAR(50)) iccid,
                CAST(ci.imsi AS VARCHAR(50)) imsi,
                ci.sim_type,
                ci.id,
                ci.id_type,
                ci.nationality,
                ci.email,
                ci.predicted_gender,
                ci.activation_date,
                CAST(ci.termination_date AS VARCHAR(50)) termination_date,
                dc.customer_ref as customer_ref,
                dc.sgw_id
              FROM dm_rop_customer_info ci
              LEFT JOIN dm_customer dc ON dc.id = ci.customer_id
              WHERE ci.msisdn = @msisdn
            ) AS virtual_table
          `;
          const customerResult = await currentPool.request()
            .input('msisdn', sql.VarChar, msisdn)
            .query(customerQuery);
          results.customer = customerResult.recordset.slice(0, limit);
        }

        if (!dataType || dataType === 'devices') {
          const devicesQuery = `
            SELECT 
              msisdn AS msisdn,
              count_devices AS count_devices
            FROM (
              SELECT 
                msisdn,
                COUNT(DISTINCT imei) count_devices
              FROM fct_er_adm
              WHERE msisdn = @msisdn
              GROUP BY msisdn
              HAVING COUNT(DISTINCT imei) > 1
            ) AS virtual_table
          `;
          const devicesResult = await currentPool.request()
            .input('msisdn', sql.VarChar, msisdn)
            .query(devicesQuery);
          results.devices = devicesResult.recordset.slice(0, limit);
        }

        if (!dataType || dataType === 'imei') {
          const imeiQuery = `
            SELECT 
              msisdn AS msisdn,
              imei AS imei,
              model_of_device AS model_of_device,
              imei_start_date AS imei_start_date,
              imei_end_date AS imei_end_date
            FROM (
              WITH all_rows AS (
                SELECT 
                  msisdn,
                  model_of_device,
                  imei,
                  detected,
                  ROW_NUMBER() OVER (PARTITION BY msisdn ORDER BY detected DESC, extraction_timestamp DESC, date DESC) as rn
                FROM fct_er_adm
                WHERE msisdn = @msisdn
              ),
              change_imei AS (
                SELECT 
                  t1.msisdn,
                  t1.imei,
                  t1.model_of_device,
                  t1.detected
                FROM all_rows t1
                LEFT JOIN all_rows t2 ON t1.msisdn = t2.msisdn AND t1.rn+1 = t2.rn
                WHERE t1.imei != COALESCE(t2.imei, '1')
              ) 
              SELECT 
                msisdn,
                imei,
                model_of_device,
                detected imei_start_date,
                LEAD(detected) OVER (PARTITION BY msisdn ORDER BY detected) imei_end_date
              FROM change_imei
            ) AS virtual_table
            ORDER BY msisdn ASC, imei_start_date DESC
          `;
          const imeiResult = await currentPool.request()
            .input('msisdn', sql.VarChar, msisdn)
            .query(imeiQuery);
          results.imei = imeiResult.recordset.slice(0, limit);
        }

      } else {
        // PostgreSQL/Greenplum queries
        if (!dataType || dataType === 'calls') {
          const callsQuery = `
            SELECT 
              'calls' AS event,
              event_type AS event_type,
              originating_msisdn AS originating_msisdn,
              terminating_msisdn AS terminating_msisdn,
              duration AS duration,
              event_start_dtm AS event_start_dtm,
              cell_id AS cell_id,
              site_a AS site_a,
              location_a AS location_a
            FROM (
              SELECT 
                'calls' as event,
                event_type,
                originating_msisdn,
                terminating_msisdn,
                duration,
                event_start_dtm,
                cell_id,
                site_a,
                location_a
              FROM MTAS_cdr 
              WHERE (originating_msisdn = $1 OR terminating_msisdn = $1)
                AND event_start_dtm IS NOT NULL
              UNION ALL
              SELECT 
                'calls' as event,
                call_type as event_type,
                caller_number as originating_msisdn,
                callee_number as terminating_msisdn,
                duration,
                call_start_time as event_start_dtm,
                cell_id,
                site_name as site_a,
                CONCAT(latitude, ',', longitude) as location_a
              FROM cdr_records 
              WHERE (caller_number = $1 OR callee_number = $1)
                AND call_start_time IS NOT NULL
            ) AS virtual_table
            ORDER BY event_start_dtm DESC
            LIMIT $2
          `;
          const callsResult = await currentPool.query(callsQuery, [msisdn, limit]);
          results.calls = callsResult.rows;
        }

        if (!dataType || dataType === 'sms') {
          const smsQuery = `
            SELECT 
              'sms' AS event,
              originating_msisdn AS originating_msisdn,
              terminating_msisdn AS terminating_msisdn,
              event_start_dtm AS event_start_dtm,
              cell_id AS cell_id
            FROM (
              SELECT 
                'sms' as event,
                originating_msisdn,
                terminating_msisdn,
                event_start_dtm,
                cell_id
              FROM MTAS_cdr 
              WHERE (originating_msisdn = $1 OR terminating_msisdn = $1)
                AND event_type = 'sms'
                AND event_start_dtm IS NOT NULL
            ) AS virtual_table
            ORDER BY event_start_dtm DESC
            LIMIT $2
          `;
          const smsResult = await currentPool.query(smsQuery, [msisdn, limit]);
          results.sms = smsResult.rows;
        }

        if (!dataType || dataType === 'data') {
          const dataQuery = `
            SELECT 
              record_start_dtm AS record_start_dtm,
              event_type AS event_type,
              ip_address AS ip_address,
              msisdn AS msisdn,
              imei AS imei,
              duration AS duration,
              cell_id AS cell_id,
              site AS site,
              location AS location
            FROM (
              SELECT 
                event_start_dtm as record_start_dtm,
                event_type,
                ip_address,
                originating_msisdn as msisdn,
                imei,
                duration,
                cell_id,
                site_a as site,
                location_a as location
              FROM MTAS_cdr 
              WHERE originating_msisdn = $1
                AND event_type = 'data'
                AND event_start_dtm IS NOT NULL
            ) AS virtual_table
            ORDER BY record_start_dtm DESC
            LIMIT $2
          `;
          const dataResult = await currentPool.query(dataQuery, [msisdn, limit]);
          results.data = dataResult.rows;
        }

        if (!dataType || dataType === 'customer') {
          const customerQuery = `
            SELECT 
              msisdn,
              subscription_status AS subs_status,
              activation_date,
              COALESCE(termination_date, '') AS termination_date,
              predicted_gender,
              first_name,
              last_name,
              email,
              iccid,
              imsi,
              id,
              id_type,
              nationality,
              number_status,
              customer_ref,
              sim_type,
              sgw_id
            FROM (
              SELECT DISTINCT 
                ci.first_name,
                ci.last_name,
                ci.msisdn,
                ci.subscription_status,
                ci.number_status,
                ci.iccid,
                ci.imsi,
                ci.sim_type,
                ci.id,
                ci.id_type,
                ci.nationality,
                ci.email,
                ci.predicted_gender,
                ci.activation_date,
                ci.termination_date,
                dc.customer_ref,
                dc.sgw_id
              FROM dm_rop_customer_info ci
              LEFT JOIN dm_customer dc ON dc.id = ci.customer_id
              WHERE ci.msisdn = $1
            ) AS customer_data
          `;
          const customerResult = await currentPool.query(customerQuery, [msisdn]);
          results.customer = customerResult.rows.slice(0, limit);
        }

        if (!dataType || dataType === 'devices') {
          const devicesQuery = `
            SELECT 
              msisdn,
              count_devices
            FROM (
              SELECT 
                msisdn,
                COUNT(DISTINCT imei) as count_devices
              FROM fct_er_adm
              WHERE msisdn = $1
              GROUP BY msisdn
              HAVING COUNT(DISTINCT imei) > 1
            ) AS devices_data
          `;
          const devicesResult = await currentPool.query(devicesQuery, [msisdn]);
          results.devices = devicesResult.rows.slice(0, limit);
        }

        if (!dataType || dataType === 'imei') {
          const imeiQuery = `
            SELECT 
              msisdn,
              imei,
              model_of_device,
              detected AS imei_start_date,
              LEAD(detected) OVER (PARTITION BY msisdn ORDER BY detected) AS imei_end_date
            FROM (
              WITH all_rows AS (
                SELECT 
                  msisdn,
                  model_of_device,
                  imei,
                  detected,
                  ROW_NUMBER() OVER (PARTITION BY msisdn ORDER BY detected DESC, extraction_timestamp DESC, date DESC) as rn
                FROM fct_er_adm
                WHERE msisdn = $1
              ),
              change_imei AS (
                SELECT 
                  t1.msisdn,
                  t1.imei,
                  t1.model_of_device,
                  t1.detected
                FROM all_rows t1
                LEFT JOIN all_rows t2 ON t1.msisdn = t2.msisdn AND t1.rn+1 = t2.rn
                WHERE t1.imei != COALESCE(t2.imei, '1')
              ) 
              SELECT 
                msisdn,
                imei,
                model_of_device,
                detected
              FROM change_imei
            ) AS virtual_table
            ORDER BY msisdn ASC, imei_start_date DESC
          `;
          const imeiResult = await currentPool.query(imeiQuery, [msisdn]);
          results.imei = imeiResult.rows;
        }
      }

      // Log the search activity
      logActivity('MSISDN_SEARCH', `Searched for MSISDN: ${msisdn}, Data type: ${dataType || 'all'}`, req.user?.username || 'unknown', req.ip);
      
      console.log(`MSISDN search completed for: ${msisdn}`);
      
      res.json({
        msisdn: msisdn,
        searchType: dataType || 'all',
        timestamp: new Date().toISOString(),
        results: results,
        summary: {
          totalResults: Object.values(results).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0),
          resultTypes: Object.keys(results),
          countsByType: Object.fromEntries(Object.entries(results).map(([key, arr]) => [key, Array.isArray(arr) ? arr.length : 0]))
        }
      });
    } catch (err) {
      console.error('Error performing MSISDN search:', err);
      res.status(500).json({ error: 'Failed to perform MSISDN search' });
    }
  } catch (routeErr) {
    console.error('Error in /api/search/msisdn route:', routeErr);
    res.status(500).json({ error: 'Failed to process MSISDN search request' });
  }
});

// Serve static UI from build output in server/public
app.use(express.static(path.join(__dirname, 'public')));

// SPA fallback to index.html for non-API routes
app.get('*', (req, res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  res.sendFile(indexPath);
});

// Start the HTTP server
app.listen(PORT, () => {
  console.log(`🚀 Server listening on port ${PORT}`);
});