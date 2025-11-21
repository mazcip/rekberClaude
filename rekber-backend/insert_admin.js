// Script to insert admin user into the database
const mysql = require('mysql2/promise');

// Database configuration based on the backend settings
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'rekber_app_db'
};

async function insertAdminUser() {
  let connection;
  
  try {
    console.log('Connecting to database...');
    connection = await mysql.createConnection(dbConfig);
    console.log('Connected successfully!');
    
    // Check if admin user already exists
    const [existingAdmin] = await connection.execute(
      'SELECT id FROM users WHERE username = ? AND role = ?', 
      ['admin', 'admin']
    );
    
    if (existingAdmin.length > 0) {
      console.log('Admin user with username "admin" already exists in the database.');
      return;
    }
    
    // Insert the new admin user
    const [result] = await connection.execute(
      'INSERT INTO users (email, username, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?)',
      [
        'admin2@rekber.com',           // email
        'admin',                       // username
        '$2b$10$hovu9UAUQtcuw49Iglxi3u148g.sMiAVf5Tds6U1XY5gcF6hVrz0e', // password hash for 'admin'
        'admin',                       // role
        true                           // is_active
      ]
    );
    
    console.log('Admin user created successfully!');
    console.log('User ID:', result.insertId);
    
  } catch (error) {
    console.error('Error inserting admin user:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed.');
    }
  }
}

insertAdminUser();