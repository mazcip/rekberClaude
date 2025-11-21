const bcrypt = require('bcrypt');

// Generate bcrypt hash for password "admin"
const generateAdminHash = async () => {
  const password = 'admin';
  const saltRounds = 10;
  
  try {
    const hash = await bcrypt.hash(password, saltRounds);
    console.log('Password: admin');
    console.log('Hash:', hash);
    
    // Generate SQL INSERT command
    const sql = `INSERT INTO users (email, username, password_hash, role, is_active) VALUES 
('admin2@rekber.com', 'admin', '${hash}', 'admin', TRUE);`;
    
    console.log('\nSQL Command to add admin user:');
    console.log(sql);
  } catch (error) {
    console.error('Error generating hash:', error);
  }
};

generateAdminHash();