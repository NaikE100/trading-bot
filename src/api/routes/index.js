const express = require('express');
const router = express.Router();

// Import route modules
const botRoutes = require('./bot');
const portfolioRoutes = require('./portfolio');
const tradeRoutes = require('./trades');
const strategyRoutes = require('./strategies');
const analyticsRoutes = require('./analytics');
const settingsRoutes = require('./settings');

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// API status endpoint
router.get('/status', (req, res) => {
  res.json({
    api: 'Trading Bot API',
    version: '1.0.0',
    status: 'operational',
    timestamp: new Date().toISOString(),
    endpoints: {
      bot: '/api/bot',
      portfolio: '/api/portfolio',
      trades: '/api/trades',
      strategies: '/api/strategies',
      analytics: '/api/analytics',
      settings: '/api/settings'
    }
  });
});

// Mount route modules
router.use('/bot', botRoutes);
router.use('/portfolio', portfolioRoutes);
router.use('/trades', tradeRoutes);
router.use('/strategies', strategyRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/settings', settingsRoutes);

// 404 handler for API routes
router.use('*', (req, res) => {
  res.status(404).json({
    error: 'API endpoint not found',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;


