const { Pool } = require('pg');

const pool = new Pool({
    user: 'majid_alhabsi2',
    password: '4mf1iwhcplQLEGkRTBOv',
    host: '10.14.25.100',
    port: 30002,
    database: 'datamart'
});

async function testTableStructure() {
    try {
        console.log('🔍 Testing PostgreSQL connection to DataMart...');
        console.log(`📍 Host: 10.14.25.100:30002`);
        console.log(`👤 User: majid_alhabsi2`);
        console.log(`🗄️ Database: datamart`);
        console.log('─'.repeat(60));

        // Test basic connection
        console.log('1️⃣ Testing basic connection...');
        const connectionTest = await pool.query('SELECT NOW() as current_time, version() as db_version');
        console.log('✅ Connection successful!');
        console.log(`⏰ Current time: ${connectionTest.rows[0].current_time}`);
        console.log(`📊 Database version: ${connectionTest.rows[0].db_version.split(',')[0]}`);
        console.log('─'.repeat(60));

        // Check available schemas
        console.log('2️⃣ Checking available schemas...');
        const schemasQuery = `
            SELECT schema_name 
            FROM information_schema.schemata 
            WHERE schema_name NOT IN ('information_schema', 'pg_catalog', 'pg_toast')
            ORDER BY schema_name;
        `;
        const schemasResult = await pool.query(schemasQuery);
        console.log('📁 Available schemas:', schemasResult.rows.map(row => row.schema_name));
        console.log('─'.repeat(60));

        // Check table structure
        console.log('3️⃣ Checking table structure for dm_rop_data_sessions...');
        const structureQuery = `
            SELECT 
                column_name, 
                data_type, 
                is_nullable,
                column_default,
                character_maximum_length
            FROM information_schema.columns
            WHERE table_schema = 'public'
            AND table_name = 'dm_rop_data_sessions'
            ORDER BY ordinal_position;
        `;
        
        const structureResult = await pool.query(structureQuery);
        
        if (structureResult.rows.length === 0) {
            console.log('❌ Table dm_rop_data_sessions not found in public schema');
            
            // Check if table exists in other schemas
            console.log('🔍 Checking other schemas for the table...');
            const tableSearchQuery = `
                SELECT 
                    table_schema,
                    table_name
                FROM information_schema.tables
                WHERE table_name LIKE '%rop%' OR table_name LIKE '%session%'
                ORDER BY table_schema, table_name;
            `;
            const tableSearchResult = await pool.query(tableSearchQuery);
            
            if (tableSearchResult.rows.length > 0) {
                console.log('📋 Found similar tables:');
                tableSearchResult.rows.forEach(row => {
                    console.log(`   - ${row.table_schema}.${row.table_name}`);
                });
            } else {
                console.log('❌ No similar tables found');
            }
        } else {
            console.log('✅ Table structure found:');
            console.table(structureResult.rows);
            
            // Check for any data
            console.log('\n4️⃣ Checking for data...');
            const sampleQuery = `
                SELECT COUNT(*) as total_rows
                FROM dm_rop_data_sessions;
            `;
            
            const countResult = await pool.query(sampleQuery);
            const totalRows = parseInt(countResult.rows[0].total_rows);
            console.log(`📊 Total rows in table: ${totalRows.toLocaleString()}`);
            
            if (totalRows > 0) {
                // Get sample data
                const sampleQuery = `
                    SELECT *
                    FROM dm_rop_data_sessions
                    LIMIT 1;
                `;
                
                const sampleResult = await pool.query(sampleQuery);
                console.log('\n📄 Sample row:');
                console.table(sampleResult.rows[0]);
                
                // Try to query with the actual data types
                console.log('\n5️⃣ Testing query with actual data types...');
                const testQuery = `
                    SELECT 
                        event_type,
                        record_start_dtm,
                        ip_address,
                        msisdn,
                        duration,
                        mccmnc,
                        tac,
                        eci,
                        site,
                        wilayat,
                        region,
                        latitude,
                        longitude,
                        report_date,
                        imei
                    FROM dm_rop_data_sessions
                    WHERE record_start_dtm IS NOT NULL
                    LIMIT 5;
                `;
                
                const testResult = await pool.query(testQuery);
                console.log('✅ Test query successful!');
                console.log(`📊 Retrieved ${testResult.rows.length} rows`);
                
                if (testResult.rows.length > 0) {
                    console.log('\n📄 Sample query results:');
                    console.table(testResult.rows);
                }
            } else {
                console.log('⚠️ No data found in the table');
            }
        }
        
    } catch (error) {
        console.error('❌ Test failed:', {
            error: error.message,
            code: error.code,
            detail: error.detail,
            hint: error.hint,
            stack: error.stack
        });
        
        // Provide specific error guidance
        if (error.code === 'ECONNREFUSED') {
            console.log('\n💡 Troubleshooting:');
            console.log('   - Check if PostgreSQL server is running on port 30002');
            console.log('   - Verify firewall settings');
            console.log('   - Confirm the server address is correct');
        } else if (error.code === '28P01') {
            console.log('\n💡 Troubleshooting:');
            console.log('   - Check username and password');
            console.log('   - Verify user has access to the database');
        } else if (error.code === '3D000') {
            console.log('\n💡 Troubleshooting:');
            console.log('   - Database "datamart" does not exist');
            console.log('   - Check database name spelling');
        }
        
    } finally {
        await pool.end();
        console.log('\n🔚 Connection closed');
    }
}

// Run the test
console.log('🚀 Starting PostgreSQL Database Test...\n');
testTableStructure();
