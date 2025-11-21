const bcrypt = require('bcrypt');

// Generate bcrypt hash for password "admin"
const generateAdminHash = async () => {
  const password = 'admin';
  const saltRounds = 10;
  
  try {
    const hash = await bcrypt.hash(password, saltRounds);
    console.log('Hash:', hash);
    console.log('\nSQL Command:');
    console.log(`INSERT INTO users (email, username, password_hash, role, is_active) VALUES ('admin2@rekber.com', 'admin', '${hash}', 'admin', TRUE);`);
  } catch (error) {
    console.error('Error generating hash:', error);
  }
};

generateAdminHash();