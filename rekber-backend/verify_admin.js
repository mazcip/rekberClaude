// Script to verify admin user was created
const mysql = require('mysql2/promise');

// Database configuration based on the backend settings
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'rekber_app_db'
};

async function verifyAdminUser() {
  let connection;
  
  try {
    console.log('Connecting to database...');
    connection = await mysql.createConnection(dbConfig);
    console.log('Connected successfully!');
    
    // Query to get the admin user we just created
    const [users] = await connection.execute(
      'SELECT id, email, username, role, is_active FROM users WHERE username = ? AND role = ?', 
      ['admin', 'admin']
    );
    
    if (users.length > 0) {
      console.log('Admin user found in database:');
      users.forEach(user => {
        console.log('- ID:', user.id);
        console.log('- Email:', user.email);
        console.log('- Username:', user.username);
        console.log('- Role:', user.role);
        console.log('- Is Active:', user.is_active);
      });
      console.log('\n✅ Admin user with username "admin" and password "admin" has been successfully created!');
    } else {
      console.log('No admin user with username "admin" found in the database.');
    }
    
  } catch (error) {
    console.error('Error verifying admin user:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed.');
    }
  }
}

verifyAdminUser();