const { Client } = require('pg');

// รายการ password ที่เป็นไปได้
const passwords = ['123456', 'postgres', 'admin', 'password', '1234', 'root', ''];

async function testConnection(password) {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: password,
    database: 'postgres', // ใช้ default database ก่อน
  });

  try {
    await client.connect();
    console.log(`✅ Connection successful with password: "${password}"`);
    
    // ลองสร้าง database cps
    try {
      await client.query('CREATE DATABASE cps');
      console.log('✅ Database "cps" created successfully');
    } catch (err) {
      if (err.code === '42P04') {
        console.log('ℹ️  Database "cps" already exists');
      } else {
        console.log('⚠️  Could not create database:', err.message);
      }
    }
    
    await client.end();
    return password;
  } catch (err) {
    console.log(`❌ Failed with password: "${password}" - ${err.message}`);
    return null;
  }
}

async function findCorrectPassword() {
  console.log('🔍 Testing PostgreSQL connection with different passwords...\n');
  
  for (const password of passwords) {
    const result = await testConnection(password);
    if (result !== null) {
      console.log(`\n🎯 Use this password in backend/.env:`);
      console.log(`DB_PASSWORD=${result}`);
      return;
    }
  }
  
  console.log('\n❌ None of the common passwords worked.');
  console.log('💡 Try these solutions:');
  console.log('1. Reset PostgreSQL password using pgAdmin');
  console.log('2. Check PostgreSQL service is running');
  console.log('3. Use different port (5433, 5434)');
}

findCorrectPassword();