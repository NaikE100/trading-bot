# Trading Bot Setup Guide

This guide will help you set up the Unfiltered Ventures Trading Bot on your system.

## Prerequisites

Before starting, ensure you have the following installed:

- **Node.js 18+** - [Download here](https://nodejs.org/)
- **MongoDB** - [Download here](https://www.mongodb.com/try/download/community)
- **Redis** - [Download here](https://redis.io/download)
- **Git** - [Download here](https://git-scm.com/)

## Quick Start

### 1. Clone and Setup

```bash
# Navigate to your project directory
cd "C:\Users\tiaan\OneDrive\Desktop\Trading bot"

# Install dependencies
npm install

# Run the setup script
npm run setup
```

### 2. Configure Environment

Edit the `.env` file with your API keys and settings:

```bash
# Copy the example file
cp env.example .env

# Edit with your preferred editor
notepad .env
```

**Required API Keys:**
- Binance API Key & Secret
- Coinbase API Key & Secret (optional)
- Kraken API Key & Secret (optional)

### 3. Start Services

**Start MongoDB:**
```bash
# Windows
mongod

# Or as a service
net start MongoDB
```

**Start Redis:**
```bash
# Windows
redis-server

# Or as a service
redis-server --service-start
```

### 4. Initialize Database

```bash
# Initialize database with indexes
npm run init-db

# Create sample data (optional)
npm run sample-data
```

### 5. Start the Trading Bot

```bash
# Production mode
npm start

# Development mode (with auto-restart)
npm run dev
```

## Detailed Setup

### Database Configuration

#### MongoDB Setup

1. **Install MongoDB Community Server**
   - Download from [MongoDB Download Center](https://www.mongodb.com/try/download/community)
   - Follow installation wizard
   - Add MongoDB to PATH

2. **Start MongoDB Service**
   ```bash
   # Start MongoDB service
   net start MongoDB
   
   # Or start manually
   mongod --dbpath C:\data\db
   ```

3. **Create Database**
   ```bash
   # Connect to MongoDB
   mongo
   
   # Create database
   use trading_bot
   ```

#### Redis Setup

1. **Install Redis for Windows**
   - Download from [Redis for Windows](https://github.com/microsoftarchive/redis/releases)
   - Or use WSL2 with Redis

2. **Start Redis**
   ```bash
   # Start Redis server
   redis-server
   
   # Or as Windows service
   redis-server --service-install
   redis-server --service-start
   ```

### Exchange API Setup

#### Binance API Setup

1. **Create Binance Account**
   - Go to [Binance](https://www.binance.com/)
   - Complete KYC verification

2. **Generate API Keys**
   - Go to Account → API Management
   - Create new API key
   - Enable "Enable Trading" permission
   - **Important**: Start with testnet for safety

3. **Configure in .env**
   ```env
   BINANCE_API_KEY=your_api_key_here
   BINANCE_SECRET=your_secret_here
   BINANCE_SANDBOX=true  # Start with sandbox mode
   ```

#### Coinbase Pro API Setup

1. **Create Coinbase Pro Account**
   - Go to [Coinbase Pro](https://pro.coinbase.com/)
   - Complete verification

2. **Generate API Keys**
   - Go to Settings → API
   - Create new API key
   - Enable trading permissions

3. **Configure in .env**
   ```env
   COINBASE_API_KEY=your_api_key_here
   COINBASE_SECRET=your_secret_here
   COINBASE_PASSPHRASE=your_passphrase_here
   ```

### Trading Configuration

#### Risk Management Settings

```env
# Risk percentage per trade (1-5% recommended)
RISK_PERCENTAGE=2.0

# Maximum concurrent positions
MAX_POSITIONS=5

# Minimum account balance
MIN_BALANCE=1000
```

#### Strategy Configuration

```env
# Default trading strategy
DEFAULT_STRATEGY=mean_reversion

# Available strategies:
# - mean_reversion
# - momentum
# - arbitrage
# - grid
# - ai_strategy
```

### Security Configuration

#### API Key Security

1. **Use Environment Variables**
   - Never commit API keys to version control
   - Use `.env` file for local development
   - Use secure environment variables in production

2. **API Key Permissions**
   - Enable only necessary permissions
   - Use IP whitelisting if possible
   - Regularly rotate API keys

3. **Encryption**
   ```env
   # Generate strong encryption key
   ENCRYPTION_KEY=your_32_character_encryption_key_here
   JWT_SECRET=your_jwt_secret_here
   ```

### Monitoring Setup

#### Telegram Notifications

1. **Create Telegram Bot**
   - Message @BotFather on Telegram
   - Create new bot with `/newbot`
   - Get bot token

2. **Get Chat ID**
   - Message your bot
   - Visit: `https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates`
   - Find your chat ID

3. **Configure in .env**
   ```env
   ENABLE_TELEGRAM_NOTIFICATIONS=true
   TELEGRAM_BOT_TOKEN=your_bot_token_here
   TELEGRAM_CHAT_ID=your_chat_id_here
   ```

#### Logging Configuration

```env
# Log levels: error, warn, info, debug
LOG_LEVEL=info

# Log files are stored in ./logs/
# - combined.log: All logs
# - error.log: Error logs only
# - exceptions.log: Uncaught exceptions
# - rejections.log: Unhandled promise rejections
```

## Development Setup

### Frontend Development

```bash
# Install frontend dependencies
cd frontend
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

### API Development

```bash
# Start with nodemon for auto-restart
npm run dev

# Run tests
npm test

# Run specific test
npm test -- --grep "Trading Bot"
```

### Database Development

```bash
# Reset database
npm run init-db

# Create sample data
npm run sample-data

# View database
mongo trading_bot
```

## Production Deployment

### Environment Setup

1. **Production Environment Variables**
   ```env
   NODE_ENV=production
   PORT=3000
   
   # Use production database
   MONGODB_URI=mongodb://your-production-db:27017/trading_bot
   REDIS_URL=redis://your-production-redis:6379
   
   # Disable sandbox mode
   BINANCE_SANDBOX=false
   COINBASE_SANDBOX=false
   ```

2. **Security Configuration**
   ```env
   # Use strong secrets
   JWT_SECRET=your_production_jwt_secret
   ENCRYPTION_KEY=your_production_encryption_key
   
   # Enable security features
   ENABLE_RATE_LIMITING=true
   ENABLE_CORS=true
   ```

### Process Management

#### Using PM2

```bash
# Install PM2
npm install -g pm2

# Start application
pm2 start src/index.js --name "trading-bot"

# Monitor
pm2 monit

# View logs
pm2 logs trading-bot
```

#### Using Docker

```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
EXPOSE 3000

CMD ["npm", "start"]
```

```bash
# Build and run
docker build -t trading-bot .
docker run -d --name trading-bot -p 3000:3000 trading-bot
```

## Troubleshooting

### Common Issues

#### MongoDB Connection Issues

```bash
# Check if MongoDB is running
net start MongoDB

# Check connection
mongo --eval "db.runCommand('ping')"
```

#### Redis Connection Issues

```bash
# Check if Redis is running
redis-cli ping

# Should return "PONG"
```

#### API Key Issues

1. **Check API Key Format**
   - Ensure no extra spaces
   - Verify key length
   - Check for typos

2. **Test API Connection**
   ```bash
   # Test Binance connection
   curl -X GET "https://api.binance.com/api/v3/ping"
   ```

#### Port Issues

```bash
# Check if port is in use
netstat -an | findstr :3000

# Kill process using port
taskkill /PID <process_id> /F
```

### Log Analysis

```bash
# View recent logs
tail -f logs/combined.log

# View error logs
tail -f logs/error.log

# Search for specific errors
grep "ERROR" logs/combined.log
```

### Performance Monitoring

```bash
# Check memory usage
node -e "console.log(process.memoryUsage())"

# Check CPU usage
top -p $(pgrep node)

# Monitor database
mongo trading_bot --eval "db.stats()"
```

## Support

If you encounter issues:

1. **Check the logs** in `./logs/` directory
2. **Verify configuration** in `.env` file
3. **Test API connections** manually
4. **Check database connectivity**
5. **Review error messages** in console

For additional help:
- Create an issue on GitHub
- Contact: support@unfilteredventures.com
- Documentation: [Full Documentation](./README.md)

---

**⚠️ Important**: Always test with small amounts and sandbox mode before live trading!


