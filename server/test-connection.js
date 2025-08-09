const sql = require('mssql');

// Database configuration
const dbConfig = {
  server: '10.14.25.100',
  port: 30002,
  database: 'DataMart',
  user: 'majid_alhabsi2',
  password: '4mf1iwhcplQLEGkRTBOv',
  options: {
    encrypt: false,
    trustServerCertificate: true,
    enableArithAbort: true,
    connectTimeout: 30000,
    requestTimeout: 30000,
  }
};

async function testConnection() {
  console.log('Testing connection to DataMart...');
  console.log('Server:', dbConfig.server);
  console.log('Port:', dbConfig.port);
  console.log('Database:', dbConfig.database);
  console.log('User:', dbConfig.user);
  console.log('---');
  
  try {
    console.log('Attempting to connect...');
    const pool = await sql.connect(dbConfig);
    console.log('✅ SUCCESS: Connected to DataMart database!');
    
    // Test a simple query
    console.log('Testing query...');
    const result = await pool.request().query('SELECT 1 as test, GETDATE() as current_time');
    console.log('✅ Query successful:', result.recordset[0]);
    
    await pool.close();
    console.log('Connection closed successfully');
    
  } catch (err) {
    console.error('❌ CONNECTION FAILED:');
    console.error('Error type:', err.constructor.name);
    console.error('Error message:', err.message);
    console.error('Error code:', err.code);
    console.error('Error number:', err.number);
    console.error('Error state:', err.state);
    
    if (err.originalError) {
      console.error('Original error:', err.originalError.message);
    }
    
    // Check if it's a network issue
    if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
      console.error('🔍 This appears to be a network connectivity issue.');
      console.error('Please check:');
      console.error('1. Network connectivity to 10.14.25.100');
      console.error('2. Firewall settings');
      console.error('3. SQL Server is running on port 30002');
    }
  }
}

testConnection();
