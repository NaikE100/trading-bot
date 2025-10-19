const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { createServer } = require('http');
const { Server } = require('socket.io');
const path = require('path');

const config = require('../config/config');
const logger = require('./utils/logger');

class SimpleTradingBotApp {
  constructor() {
    this.app = express();
    this.server = createServer(this.app);
    this.io = new Server(this.server, {
      cors: config.server.cors
    });
    this.isRunning = false;
    this.mockData = {
      balance: { total: 10000, available: 8000, locked: 2000 },
      positions: [],
      performance: { totalPnl: 0, dailyPnl: 0, winRate: 0 },
      risk: { maxDrawdown: 0, riskScore: 'Low', exposure: 0 }
    };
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
    this.app.get('/api/status', (req, res) => {
      res.json({
        success: true,
        data: {
          isRunning: this.isRunning,
          positions: this.mockData.positions,
          balance: this.mockData.balance,
          performance: this.mockData.performance,
          risk: this.mockData.risk,
          timestamp: new Date()
        }
      });
    });

    this.app.get('/api/portfolio', (req, res) => {
      res.json({
        success: true,
        data: {
          balances: this.mockData.balance,
          positions: this.mockData.positions,
          performance: this.mockData.performance,
          timestamp: new Date().toISOString()
        }
      });
    });

    this.app.get('/api/trades', (req, res) => {
      res.json({
        success: true,
        data: {
          trades: [],
          pagination: { page: 1, limit: 50, total: 0, pages: 0 }
        }
      });
    });

    this.app.get('/api/strategies', (req, res) => {
      res.json({
        success: true,
        data: ['mean_reversion', 'momentum', 'arbitrage', 'grid']
      });
    });

    this.app.get('/api/analytics/overview', (req, res) => {
      res.json({
        success: true,
        data: {
          period: { start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), end: new Date() },
          trades: { totalTrades: 0, totalPnl: 0, totalFees: 0, avgPnl: 0, winningTrades: 0, losingTrades: 0 },
          positions: { totalPositions: 0, openPositions: 0, closedPositions: 0, totalRealizedPnl: 0, totalUnrealizedPnl: 0 },
          portfolio: { totalValue: 10000, availableBalance: 8000, lockedBalance: 2000, totalReturn: 0, maxDrawdown: 0, sharpeRatio: 0 }
        }
      });
    });

    // Bot control endpoints
    this.app.post('/api/bot/start', (req, res) => {
      this.isRunning = true;
      this.io.emit('botStatus', { status: 'running', timestamp: new Date() });
      res.json({
        success: true,
        message: 'Bot started successfully',
        timestamp: new Date().toISOString()
      });
    });

    this.app.post('/api/bot/stop', (req, res) => {
      this.isRunning = false;
      this.io.emit('botStatus', { status: 'stopped', timestamp: new Date() });
      res.json({
        success: true,
        message: 'Bot stopped successfully',
        timestamp: new Date().toISOString()
      });
    });

    this.app.post('/api/bot/pause', (req, res) => {
      this.io.emit('botStatus', { status: 'paused', timestamp: new Date() });
      res.json({
        success: true,
        message: 'Bot paused successfully',
        timestamp: new Date().toISOString()
      });
    });

    // Serve static files from frontend
    this.app.use(express.static('frontend'));

    // Catch all handler for SPA
    this.app.get('*', (req, res) => {
      res.sendFile('index.html', { root: 'frontend' });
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

  setupErrorHandling() {
    this.app.use((err, req, res, next) => {
      logger.error('API Error:', err);
      res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        timestamp: new Date().toISOString()
      });
    });
  }

  async start() {
    try {
      logger.info('Starting Simple Trading Bot...');

      // Setup middleware
      this.setupMiddleware();
      
      // Setup routes
      this.setupRoutes();
      
      // Setup error handling
      this.setupErrorHandling();
      
      // Setup Socket.IO
      this.setupSocketIO();
      
      this.server.listen(config.server.port, () => {
        logger.info(`🚀 Trading bot server running on port ${config.server.port}`);
        logger.info(`🌐 Dashboard: http://localhost:${config.server.port}`);
        logger.info(`📊 API: http://localhost:${config.server.port}/api/status`);
        logger.info(`💡 This is a demo version - no database required!`);
      });
    } catch (error) {
      logger.error('Failed to start trading bot:', error);
      process.exit(1);
    }
  }
}

// Start the application
if (require.main === module) {
  const app = new SimpleTradingBotApp();
  app.start();
}

module.exports = SimpleTradingBotApp;

