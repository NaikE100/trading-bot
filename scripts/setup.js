const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Setting up Unfiltered Ventures Trading Bot...\n');

// Create necessary directories
const directories = [
  'logs',
  'data',
  'backups',
  'frontend/dist',
  'frontend/src',
  'frontend/src/components',
  'frontend/src/views',
  'frontend/src/assets',
  'frontend/src/utils'
];

console.log('📁 Creating directories...');
directories.forEach(dir => {
  const dirPath = path.join(process.cwd(), dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`   ✓ Created ${dir}`);
  } else {
    console.log(`   - ${dir} already exists`);
  }
});

// Create .env file if it doesn't exist
console.log('\n🔧 Setting up environment...');
const envPath = path.join(process.cwd(), '.env');
const envExamplePath = path.join(process.cwd(), 'env.example');

if (!fs.existsSync(envPath)) {
  if (fs.existsSync(envExamplePath)) {
    fs.copyFileSync(envExamplePath, envPath);
    console.log('   ✓ Created .env from env.example');
  } else {
    // Create basic .env file
    const envContent = `# Trading Bot Configuration
NODE_ENV=development
PORT=3000

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/trading_bot
REDIS_URL=redis://localhost:6379

# Exchange API Keys (Add your keys here)
BINANCE_API_KEY=your_binance_api_key_here
BINANCE_SECRET=your_binance_secret_here
BINANCE_SANDBOX=true

# Trading Configuration
DEFAULT_STRATEGY=mean_reversion
RISK_PERCENTAGE=2.0
MAX_POSITIONS=5
MIN_BALANCE=1000

# Security
JWT_SECRET=your_jwt_secret_here
ENCRYPTION_KEY=your_encryption_key_here

# Monitoring
LOG_LEVEL=info
`;
    fs.writeFileSync(envPath, envContent);
    console.log('   ✓ Created .env file');
  }
} else {
  console.log('   - .env file already exists');
}

// Create database initialization script
console.log('\n🗄️ Setting up database...');
const dbInitScript = `
const mongoose = require('mongoose');
const config = require('../config/config');

async function initializeDatabase() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(config.database.mongodb.uri, config.database.mongodb.options);
    console.log('✓ Connected to MongoDB');
    
    // Create indexes
    console.log('Creating database indexes...');
    
    // Trade indexes
    const Trade = require('../src/api/models/Trade');
    await Trade.collection.createIndex({ exchange: 1, symbol: 1, timestamp: -1 });
    await Trade.collection.createIndex({ strategy: 1, timestamp: -1 });
    await Trade.collection.createIndex({ status: 1, timestamp: -1 });
    console.log('✓ Trade indexes created');
    
    // Position indexes
    const Position = require('../src/api/models/Position');
    await Position.collection.createIndex({ symbol: 1, status: 1 });
    await Position.collection.createIndex({ strategy: 1, status: 1 });
    await Position.collection.createIndex({ openedAt: -1 });
    console.log('✓ Position indexes created');
    
    // Portfolio indexes
    const Portfolio = require('../src/api/models/Portfolio');
    await Portfolio.collection.createIndex({ portfolioId: 1 });
    await Portfolio.collection.createIndex({ createdAt: -1 });
    console.log('✓ Portfolio indexes created');
    
    console.log('✓ Database initialization complete');
    process.exit(0);
  } catch (error) {
    console.error('✗ Database initialization failed:', error);
    process.exit(1);
  }
}

initializeDatabase();
`;

fs.writeFileSync(path.join(process.cwd(), 'scripts', 'init-database.js'), dbInitScript);
console.log('   ✓ Created database initialization script');

// Create sample data script
const sampleDataScript = `
const mongoose = require('mongoose');
const config = require('../config/config');
const Trade = require('../src/api/models/Trade');
const Position = require('../src/api/models/Position');
const Portfolio = require('../src/api/models/Portfolio');

async function createSampleData() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(config.database.mongodb.uri, config.database.mongodb.options);
    
    console.log('Creating sample data...');
    
    // Create sample portfolio
    const portfolio = new Portfolio({
      portfolioId: 'main-portfolio',
      name: 'Main Portfolio',
      balances: {
        total: 10000,
        available: 8000,
        locked: 2000,
        currencies: [
          { currency: 'USDT', amount: 10000, available: 8000, locked: 2000 }
        ]
      }
    });
    await portfolio.save();
    console.log('✓ Sample portfolio created');
    
    // Create sample trades
    const sampleTrades = [
      {
        tradeId: 'trade-001',
        orderId: 'order-001',
        exchange: 'binance',
        symbol: 'BTC/USDT',
        side: 'buy',
        type: 'market',
        amount: 0.1,
        price: 45000,
        filledAmount: 0.1,
        averagePrice: 45000,
        status: 'filled',
        timestamp: new Date(Date.now() - 86400000), // 1 day ago
        strategy: 'mean_reversion',
        fees: 4.5,
        pnl: 0
      },
      {
        tradeId: 'trade-002',
        orderId: 'order-002',
        exchange: 'binance',
        symbol: 'ETH/USDT',
        side: 'buy',
        type: 'market',
        amount: 1.0,
        price: 3000,
        filledAmount: 1.0,
        averagePrice: 3000,
        status: 'filled',
        timestamp: new Date(Date.now() - 172800000), // 2 days ago
        strategy: 'momentum',
        fees: 3.0,
        pnl: 0
      }
    ];
    
    for (const tradeData of sampleTrades) {
      const trade = new Trade(tradeData);
      await trade.save();
    }
    console.log('✓ Sample trades created');
    
    // Create sample positions
    const samplePositions = [
      {
        positionId: 'pos-001',
        symbol: 'BTC/USDT',
        exchange: 'binance',
        side: 'long',
        size: 0.1,
        entryPrice: 45000,
        currentPrice: 46000,
        status: 'open',
        openedAt: new Date(Date.now() - 86400000),
        strategy: 'mean_reversion',
        stopLoss: 42000,
        takeProfit: 48000,
        maxRisk: 200
      }
    ];
    
    for (const positionData of samplePositions) {
      const position = new Position(positionData);
      await position.save();
    }
    console.log('✓ Sample positions created');
    
    console.log('✓ Sample data creation complete');
    process.exit(0);
  } catch (error) {
    console.error('✗ Sample data creation failed:', error);
    process.exit(1);
  }
}

createSampleData();
`;

fs.writeFileSync(path.join(process.cwd(), 'scripts', 'create-sample-data.js'), sampleDataScript);
console.log('   ✓ Created sample data script');

// Create package.json scripts
console.log('\n📦 Updating package.json scripts...');
const packageJsonPath = path.join(process.cwd(), 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

packageJson.scripts = {
  ...packageJson.scripts,
  'init-db': 'node scripts/init-database.js',
  'sample-data': 'node scripts/create-sample-data.js',
  'setup-full': 'npm run init-db && npm run sample-data'
};

fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
console.log('   ✓ Updated package.json scripts');

// Create gitignore
console.log('\n📝 Creating .gitignore...');
const gitignoreContent = `# Dependencies
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Logs
logs/
*.log

# Runtime data
pids/
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/

# nyc test coverage
.nyc_output

# Dependency directories
node_modules/
jspm_packages/

# Optional npm cache directory
.npm

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# dotenv environment variables file
.env

# IDE files
.vscode/
.idea/
*.swp
*.swo

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# Build outputs
dist/
build/
frontend/dist/

# Database files
*.db
*.sqlite

# Backup files
backups/
*.backup

# Trading data
data/
trades/
positions/

# API keys and secrets
secrets/
keys/
*.key
*.pem
`;

fs.writeFileSync(path.join(process.cwd(), '.gitignore'), gitignoreContent);
console.log('   ✓ Created .gitignore');

// Create initial log files
console.log('\n📊 Setting up logging...');
const logDirs = ['logs'];
logDirs.forEach(dir => {
  const dirPath = path.join(process.cwd(), dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
});

// Create empty log files
const logFiles = ['combined.log', 'error.log', 'exceptions.log', 'rejections.log'];
logFiles.forEach(file => {
  const filePath = path.join(process.cwd(), 'logs', file);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, '');
  }
});
console.log('   ✓ Log files created');

console.log('\n🎉 Setup complete!');
console.log('\nNext steps:');
console.log('1. Install dependencies: npm install');
console.log('2. Configure your API keys in .env file');
console.log('3. Start MongoDB and Redis');
console.log('4. Initialize database: npm run init-db');
console.log('5. Create sample data: npm run sample-data');
console.log('6. Start the bot: npm start');
console.log('\nFor development: npm run dev');
console.log('\nDashboard will be available at: http://localhost:3000');


