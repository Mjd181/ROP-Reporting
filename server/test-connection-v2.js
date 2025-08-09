const sql = require('mssql');

// Try different database configurations
const configs = [
  {
    name: 'Config 1 - Standard',
    config: {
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
    }
  },
  {
    name: 'Config 2 - No Database',
    config: {
      server: '10.14.25.100',
      port: 30002,
      user: 'majid_alhabsi2',
      password: '4mf1iwhcplQLEGkRTBOv',
      options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true,
        connectTimeout: 30000,
        requestTimeout: 30000,
      }
    }
  },
  {
    name: 'Config 3 - Master Database',
    config: {
      server: '10.14.25.100',
      port: 30002,
      database: 'master',
      user: 'majid_alhabsi2',
      password: '4mf1iwhcplQLEGkRTBOv',
      options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true,
        connectTimeout: 30000,
        requestTimeout: 30000,
      }
    }
  },
  {
    name: 'Config 4 - Different Auth',
    config: {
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
        authentication: {
          type: 'default'
        }
      }
    }
  }
];

async function testConfig(config, name) {
  console.log(`\n🔍 Testing ${name}...`);
  console.log('Config:', JSON.stringify(config, null, 2));
  
  try {
    const pool = await sql.connect(config);
    console.log(`✅ SUCCESS: ${name} - Connected!`);
    
    // Test query
    const result = await pool.request().query('SELECT @@VERSION as version, DB_NAME() as current_db');
    console.log('✅ Query result:', result.recordset[0]);
    
    await pool.close();
    return true;
    
  } catch (err) {
    console.error(`❌ FAILED: ${name}`);
    console.error('Error:', err.message);
    console.error('Code:', err.code);
    return false;
  }
}

async function testAllConfigs() {
  console.log('🚀 Testing multiple SQL Server configurations...');
  console.log('Server: 10.14.25.100:30002');
  console.log('User: majid_alhabsi2');
  console.log('Password: 4mf1iwhcplQLEGkRTBOv');
  console.log('='.repeat(60));
  
  for (const config of configs) {
    const success = await testConfig(config.config, config.name);
    if (success) {
      console.log(`\n🎉 Found working configuration: ${config.name}`);
      return config.config;
    }
  }
  
  console.log('\n❌ All configurations failed. Possible issues:');
  console.log('1. Incorrect username/password');
  console.log('2. User lacks permissions');
  console.log('3. Database name is incorrect');
  console.log('4. SQL Server authentication mode issues');
  console.log('5. Network/firewall restrictions');
  
  return null;
}

testAllConfigs();
