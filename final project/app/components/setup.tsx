const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up Inventory Management System...\n');

// Check if .env.local exists
const envPath = path.join(__dirname, '..', '.env.local');
if (!fs.existsSync(envPath)) {
  console.log('📝 Creating .env.local file...');
  const envContent = `# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=inventory_db

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-at-least-32-characters-long-change-this-in-production

# Email Configuration (for OTP)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Next.js Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-nextauth-secret
`;
  fs.writeFileSync(envPath, envContent);
  console.log('✅ .env.local created. Please update with your actual credentials.\n');
}

console.log('📦 Installing dependencies...');
exec('npm install', (error, stdout, stderr) => {
  if (error) {
    console.error('❌ Error installing dependencies:', error);
    return;
  }
  
  console.log('✅ Dependencies installed successfully!\n');
  
  console.log('🗄️  Initializing database...');
  exec('npm run init-db', (error, stdout, stderr) => {
    if (error) {
      console.error('❌ Error initializing database:', error);
      return;
    }
    
    console.log('✅ Database initialized successfully!\n');
    console.log('🎉 Setup completed! You can now run:');
    console.log('   npm run dev');
    console.log('\n📋 Default login credentials:');
    console.log('   Manager: manager@example.com / 123456');
    console.log('   Staff: staff@example.com / 123456');
  });
});