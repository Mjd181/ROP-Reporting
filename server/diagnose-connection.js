const net = require('net');
const sql = require('mssql');

console.log('🔍 DataMart Connection Diagnostic Tool');
console.log('=====================================');
console.log('Server: 10.14.25.100:30002');
console.log('User: majid_alhabsi2');
console.log('Database: DataMart');
console.log('');

// Test 1: Basic TCP connection
async function testTCPConnection() {
  console.log('1️⃣ Testing basic TCP connection...');
  
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const timeout = setTimeout(() => {
      socket.destroy();
      console.log('❌ TCP connection timeout');
      resolve(false);
    }, 5000);
    
    socket.connect(30002, '10.14.25.100', () => {
      clearTimeout(timeout);
      console.log('✅ TCP connection successful');
      socket.destroy();
      resolve(true);
    });
    
    socket.on('error', (err) => {
      clearTimeout(timeout);
      console.log('❌ TCP connection failed:', err.message);
      resolve(false);
    });
  });
}

// Test 2: SQL Server handshake
async function testSQLHandshake() {
  console.log('\n2️⃣ Testing SQL Server handshake...');
  
  const config = {
    server: '10.14.25.100',
    port: 30002,
    user: 'majid_alhabsi2',
    password: '4mf1iwhcplQLEGkRTBOv',
    options: {
      encrypt: false,
      trustServerCertificate: true,
      enableArithAbort: true,
      connectTimeout: 10000,
      requestTimeout: 10000,
    }
  };
  
  try {
    const pool = await sql.connect(config);
    console.log('✅ SQL Server handshake successful');
    await pool.close();
    return true;
  } catch (err) {
    console.log('❌ SQL Server handshake failed:', err.message);
    console.log('   Error code:', err.code);
    console.log('   Error number:', err.number);
    console.log('   Error state:', err.state);
    return false;
  }
}

// Test 3: Database access
async function testDatabaseAccess() {
  console.log('\n3️⃣ Testing database access...');
  
  const config = {
    server: '10.14.25.100',
    port: 30002,
    database: 'DataMart',
    user: 'majid_alhabsi2',
    password: '4mf1iwhcplQLEGkRTBOv',
    options: {
      encrypt: false,
      trustServerCertificate: true,
      enableArithAbort: true,
      connectTimeout: 10000,
      requestTimeout: 10000,
    }
  };
  
  try {
    const pool = await sql.connect(config);
    console.log('✅ Database connection successful');
    
    // Test query
    const result = await pool.request().query('SELECT @@VERSION as version');
    console.log('✅ Query successful:', result.recordset[0].version.substring(0, 50) + '...');
    
    await pool.close();
    return true;
  } catch (err) {
    console.log('❌ Database access failed:', err.message);
    console.log('   Error code:', err.code);
    console.log('   Error number:', err.number);
    console.log('   Error state:', err.state);
    return false;
  }
}

// Test 4: Alternative authentication methods
async function testAlternativeAuth() {
  console.log('\n4️⃣ Testing alternative authentication...');
  
  const configs = [
    {
      name: 'Windows Authentication (if available)',
      config: {
        server: '10.14.25.100',
        port: 30002,
        database: 'DataMart',
        options: {
          encrypt: false,
          trustServerCertificate: true,
          enableArithAbort: true,
          connectTimeout: 10000,
          requestTimeout: 10000,
          trustedConnection: true
        }
      }
    },
    {
      name: 'Different port (1433)',
      config: {
        server: '10.14.25.100',
        port: 1433,
        database: 'DataMart',
        user: 'majid_alhabsi2',
        password: '4mf1iwhcplQLEGkRTBOv',
        options: {
          encrypt: false,
          trustServerCertificate: true,
          enableArithAbort: true,
          connectTimeout: 10000,
          requestTimeout: 10000,
        }
      }
    }
  ];
  
  for (const test of configs) {
    console.log(`   Testing: ${test.name}`);
    try {
      const pool = await sql.connect(test.config);
      console.log(`   ✅ ${test.name} - SUCCESS`);
      await pool.close();
      return test.config;
    } catch (err) {
      console.log(`   ❌ ${test.name} - FAILED: ${err.message}`);
    }
  }
  
  return null;
}

async function runDiagnostics() {
  const tcpSuccess = await testTCPConnection();
  const handshakeSuccess = await testSQLHandshake();
  const dbSuccess = await testDatabaseAccess();
  const altAuth = await testAlternativeAuth();
  
  console.log('\n📊 DIAGNOSTIC SUMMARY');
  console.log('====================');
  console.log(`TCP Connection: ${tcpSuccess ? '✅' : '❌'}`);
  console.log(`SQL Handshake: ${handshakeSuccess ? '✅' : '❌'}`);
  console.log(`Database Access: ${dbSuccess ? '✅' : '❌'}`);
  console.log(`Alternative Auth: ${altAuth ? '✅' : '❌'}`);
  
  if (!tcpSuccess) {
    console.log('\n🔧 RECOMMENDATIONS:');
    console.log('1. Check network connectivity');
    console.log('2. Verify firewall settings');
    console.log('3. Confirm SQL Server is running on port 30002');
  } else if (!handshakeSuccess) {
    console.log('\n🔧 RECOMMENDATIONS:');
    console.log('1. Verify username/password');
    console.log('2. Check SQL Server authentication mode');
    console.log('3. Confirm user account exists and is enabled');
  } else if (!dbSuccess) {
    console.log('\n🔧 RECOMMENDATIONS:');
    console.log('1. Verify database name "DataMart" exists');
    console.log('2. Check user permissions on database');
    console.log('3. Confirm user has access to the database');
  }
  
  if (altAuth) {
    console.log('\n🎉 ALTERNATIVE CONFIGURATION FOUND:');
    console.log(JSON.stringify(altAuth, null, 2));
  }
}

runDiagnostics();
