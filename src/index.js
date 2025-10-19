const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const redis = require('redis');
const { createServer } = require('http');
const { Server } = require('socket.io');
const cron = require('node-cron');

const config = require('../config/config');
const logger = require('./utils/logger');
const TradingBot = require('./core/TradingBot');
const ApiRoutes = require('./api/routes');
const { errorHandler } = require('./api/middleware/errorHandler');

class TradingBotApp {
  constructor() {
    this.app = express();
    this.server = createServer(this.app);
    this.io = new Server(this.server, {
      cors: config.server.cors
    });
    this.tradingBot = null;
    this.redisClient = null;
  }

  async initialize() {
    try {
      // Setup middleware
      this.setupMiddleware();
      
      // Connect to databases
      await this.connectDatabases();
      
      // Initialize trading bot
      this.tradingBot = new TradingBot(config, this.io);
      await this.tradingBot.initialize();
      
      // Setup routes
      this.setupRoutes();
      
      // Setup error handling
      this.setupErrorHandling();
      
      // Setup scheduled tasks
      this.setupScheduledTasks();
      
      // Setup Socket.IO
      this.setupSocketIO();
      
      logger.info('Trading bot application initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize trading bot:', error);
      process.exit(1);
    }
  }

  setupMiddleware() {
    this.app.use(helmet());
    this.app.use(cors(config.server.cors));
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));
    
    // Request logging
    this.app.use((req, res, next) => {
      logger.info(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });
      next();
    });
  }

  async connectDatabases() {
    try {
      // MongoDB connection
      await mongoose.connect(config.database.mongodb.uri, config.database.mongodb.options);
      logger.info('Connected to MongoDB');

      // Redis connection (optional)
      const enableRedis = process.env.ENABLE_REDIS !== 'false';
      if (enableRedis && config?.database?.redis?.url) {
        try {
          this.redisClient = redis.createClient({
            url: config.database.redis.url,
            ...config.database.redis
          });

          this.redisClient.on('error', (err) => logger.error('Redis Client Error:', err));
          this.redisClient.on('connect', () => logger.info('Connected to Redis'));

          await this.redisClient.connect();
        } catch (redisError) {
          logger.error('Redis connection failed, continuing without Redis:', redisError);
          this.redisClient = null;
        }
      } else {
        logger.info('Redis disabled or not configured; continuing without Redis');
      }
    } catch (error) {
      logger.error('Database connection failed:', error);
      throw error;
    }
  }

  setupRoutes() {
    // Health check
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage()
      });
    });

    // API routes
    this.app.use('/api', ApiRoutes);

    // Serve static files from frontend
    this.app.use(express.static('frontend/dist'));

    // Catch all handler for SPA
    this.app.get('*', (req, res) => {
      res.sendFile('index.html', { root: 'frontend/dist' });
    });
  }

  setupErrorHandling() {
    this.app.use(errorHandler);
    
    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
      process.exit(1);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => this.shutdown());
    process.on('SIGINT', () => this.shutdown());
  }

  setupScheduledTasks() {
    // Market data update every minute
    cron.schedule('* * * * *', async () => {
      try {
        if (this.tradingBot) {
          await this.tradingBot.updateMarketData();
        }
      } catch (error) {
        logger.error('Scheduled market data update failed:', error);
      }
    });

    // Portfolio rebalancing every hour
    cron.schedule('0 * * * *', async () => {
      try {
        if (this.tradingBot) {
          await this.tradingBot.rebalancePortfolio();
        }
      } catch (error) {
        logger.error('Scheduled portfolio rebalancing failed:', error);
      }
    });

    // Risk assessment every 15 minutes
    cron.schedule('*/15 * * * *', async () => {
      try {
        if (this.tradingBot) {
          await this.tradingBot.assessRisk();
        }
      } catch (error) {
        logger.error('Scheduled risk assessment failed:', error);
      }
    });
  }

  setupSocketIO() {
    this.io.on('connection', (socket) => {
      logger.info('Client connected:', socket.id);

      socket.on('subscribe', (channel) => {
        socket.join(channel);
        logger.info(`Client ${socket.id} subscribed to ${channel}`);
      });

      socket.on('unsubscribe', (channel) => {
        socket.leave(channel);
        logger.info(`Client ${socket.id} unsubscribed from ${channel}`);
      });

      socket.on('disconnect', () => {
        logger.info('Client disconnected:', socket.id);
      });
    });
  }

  async start() {
    try {
      await this.initialize();
      
      this.server.listen(config.server.port, () => {
        logger.info(`Trading bot server running on port ${config.server.port}`);
        logger.info(`Environment: ${config.server.env}`);
        logger.info(`Dashboard: http://localhost:${config.server.port}`);
      });
    } catch (error) {
      logger.error('Failed to start trading bot:', error);
      process.exit(1);
    }
  }

  async shutdown() {
    logger.info('Shutting down trading bot...');
    
    try {
      // Stop trading bot
      if (this.tradingBot) {
        await this.tradingBot.stop();
      }

      // Close database connections
      if (this.redisClient) {
        await this.redisClient.quit();
      }
      
      await mongoose.connection.close();
      
      // Close server
      this.server.close(() => {
        logger.info('Trading bot shutdown complete');
        process.exit(0);
      });
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  }
}

// Start the application
if (require.main === module) {
  const app = new TradingBotApp();
  app.start();
}

module.exports = TradingBotApp;


