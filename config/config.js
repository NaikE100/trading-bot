const dotenv = require('dotenv');
dotenv.config();

const config = {
  // Server Configuration
  server: {
    port: process.env.PORT || 3000,
    env: process.env.NODE_ENV || 'development',
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
      credentials: true
    }
  },

  // Database Configuration
  database: {
    mongodb: {
      uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/trading_bot',
      options: {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      }
    },
    redis: {
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      retryDelayOnFailover: 100,
      enableReadyCheck: false,
      maxRetriesPerRequest: null,
    }
  },

  // Exchange Configuration
  exchanges: {
    binance: {
      apiKey: process.env.BINANCE_API_KEY,
      secret: process.env.BINANCE_SECRET,
      sandbox: process.env.BINANCE_SANDBOX === 'true',
      rateLimit: 1200,
      enableRateLimit: true
    },
    coinbase: {
      apiKey: process.env.COINBASE_API_KEY,
      secret: process.env.COINBASE_SECRET,
      passphrase: process.env.COINBASE_PASSPHRASE,
      sandbox: process.env.COINBASE_SANDBOX === 'true'
    },
    kraken: {
      apiKey: process.env.KRAKEN_API_KEY,
      secret: process.env.KRAKEN_SECRET,
      sandbox: process.env.KRAKEN_SANDBOX === 'true'
    }
  },

  // Trading Configuration
  trading: {
    defaultStrategy: process.env.DEFAULT_STRATEGY || 'mean_reversion',
    riskPercentage: parseFloat(process.env.RISK_PERCENTAGE) || 2.0,
    maxPositions: parseInt(process.env.MAX_POSITIONS) || 5,
    minBalance: parseFloat(process.env.MIN_BALANCE) || 1000,
    defaultTimeframe: '1h',
    supportedTimeframes: ['1m', '5m', '15m', '1h', '4h', '1d'],
    maxOrderSize: 10000,
    minOrderSize: 10
  },

  // AI/ML Configuration
  ai: {
    openaiApiKey: process.env.OPENAI_API_KEY,
    useAiAnalysis: process.env.USE_AI_ANALYSIS === 'true',
    model: 'gpt-4',
    maxTokens: 1000,
    temperature: 0.7
  },

  // Security Configuration
  security: {
    jwtSecret: process.env.JWT_SECRET || 'your-secret-key',
    encryptionKey: process.env.ENCRYPTION_KEY || 'your-encryption-key',
    tokenExpiry: '24h',
    bcryptRounds: 12
  },

  // Monitoring Configuration
  monitoring: {
    logLevel: process.env.LOG_LEVEL || 'info',
    enableTelegram: process.env.ENABLE_TELEGRAM_NOTIFICATIONS === 'true',
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN,
    telegramChatId: process.env.TELEGRAM_CHAT_ID,
    enableEmail: process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true',
    emailService: process.env.EMAIL_SERVICE || 'gmail',
    emailUser: process.env.EMAIL_USER,
    emailPassword: process.env.EMAIL_PASSWORD
  },

  // Webhook Configuration
  webhooks: {
    enabled: process.env.ENABLE_WEBHOOKS === 'true',
    secret: process.env.WEBHOOK_SECRET,
    endpoints: {
      trade: '/webhook/trade',
      position: '/webhook/position',
      alert: '/webhook/alert'
    }
  },

  // Strategy Configuration
  strategies: {
    meanReversion: {
      enabled: true,
      lookbackPeriod: 20,
      threshold: 2.0,
      stopLoss: 0.02,
      takeProfit: 0.03
    },
    momentum: {
      enabled: true,
      lookbackPeriod: 14,
      threshold: 0.5,
      stopLoss: 0.015,
      takeProfit: 0.025
    },
    arbitrage: {
      enabled: true,
      minProfit: 0.001,
      maxSlippage: 0.0005
    },
    grid: {
      enabled: true,
      gridSize: 0.01,
      gridCount: 10,
      stopLoss: 0.05
    }
  }
};

module.exports = config;


