const fs = require('fs');
const path = require('path');

console.log('🧪 Testing Trading Bot Setup...\n');

// Test 1: Check if all required files exist
const requiredFiles = [
  'package.json',
  'src/index.js',
  'src/core/TradingBot.js',
  'src/exchanges/ExchangeManager.js',
  'src/strategies/StrategyManager.js',
  'src/risk/RiskManager.js',
  'src/portfolio/PortfolioManager.js',
  'src/ai/AIManager.js',
  'config/config.js',
  'frontend/index.html'
];

console.log('📁 Checking required files...');
let allFilesExist = true;

requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`   ✓ ${file}`);
  } else {
    console.log(`   ✗ ${file} - MISSING`);
    allFilesExist = false;
  }
});

// Test 2: Check if directories exist
const requiredDirs = [
  'src',
  'src/core',
  'src/exchanges',
  'src/strategies',
  'src/risk',
  'src/portfolio',
  'src/ai',
  'src/api',
  'src/api/routes',
  'src/api/models',
  'src/api/middleware',
  'src/utils',
  'config',
  'frontend',
  'scripts',
  'docs',
  'logs'
];

console.log('\n📂 Checking required directories...');
requiredDirs.forEach(dir => {
  if (fs.existsSync(dir)) {
    console.log(`   ✓ ${dir}/`);
  } else {
    console.log(`   ✗ ${dir}/ - MISSING`);
    allFilesExist = false;
  }
});

// Test 3: Check package.json dependencies
console.log('\n📦 Checking package.json...');
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const requiredDeps = [
    'express',
    'ccxt',
    'mongoose',
    'redis',
    'socket.io',
    'winston',
    'joi',
    'axios'
  ];
  
  requiredDeps.forEach(dep => {
    if (packageJson.dependencies && packageJson.dependencies[dep]) {
      console.log(`   ✓ ${dep}`);
    } else {
      console.log(`   ✗ ${dep} - MISSING`);
      allFilesExist = false;
    }
  });
} catch (error) {
  console.log('   ✗ Error reading package.json');
  allFilesExist = false;
}

// Test 4: Check environment file
console.log('\n🔧 Checking environment setup...');
if (fs.existsSync('.env')) {
  console.log('   ✓ .env file exists');
} else if (fs.existsSync('env.example')) {
  console.log('   ⚠ .env file missing, but env.example exists');
} else {
  console.log('   ✗ No environment file found');
  allFilesExist = false;
}

// Test 5: Check logs directory
console.log('\n📊 Checking logs setup...');
if (fs.existsSync('logs')) {
  console.log('   ✓ logs directory exists');
  const logFiles = ['combined.log', 'error.log', 'exceptions.log', 'rejections.log'];
  logFiles.forEach(file => {
    if (fs.existsSync(`logs/${file}`)) {
      console.log(`   ✓ logs/${file}`);
    } else {
      console.log(`   - logs/${file} (will be created on first run)`);
    }
  });
} else {
  console.log('   ✗ logs directory missing');
  allFilesExist = false;
}

// Test 6: Check frontend
console.log('\n🎨 Checking frontend...');
if (fs.existsSync('frontend/index.html')) {
  console.log('   ✓ Frontend HTML exists');
} else {
  console.log('   ✗ Frontend HTML missing');
  allFilesExist = false;
}

// Summary
console.log('\n' + '='.repeat(50));
if (allFilesExist) {
  console.log('🎉 Setup test PASSED! All required files and directories exist.');
  console.log('\nNext steps:');
  console.log('1. Configure your API keys in .env file');
  console.log('2. Start MongoDB and Redis services');
  console.log('3. Run: npm run init-db');
  console.log('4. Run: npm start');
  console.log('5. Open: http://localhost:3000');
} else {
  console.log('❌ Setup test FAILED! Some files or directories are missing.');
  console.log('Please run the setup script again: node scripts/setup.js');
}
console.log('='.repeat(50));


