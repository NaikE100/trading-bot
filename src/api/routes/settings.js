const express = require('express');
const router = express.Router();
const config = require('../../../config/config');
const logger = require('../../utils/logger');

// Get all settings
router.get('/', async (req, res) => {
  try {
    const settings = {
      trading: {
        defaultStrategy: config.trading.defaultStrategy,
        riskPercentage: config.trading.riskPercentage,
        maxPositions: config.trading.maxPositions,
        minBalance: config.trading.minBalance,
        defaultTimeframe: config.trading.defaultTimeframe,
        supportedTimeframes: config.trading.supportedTimeframes
      },
      strategies: config.strategies,
      monitoring: {
        logLevel: config.monitoring.logLevel,
        enableTelegram: config.monitoring.enableTelegram,
        enableEmail: config.monitoring.enableEmail
      },
      security: {
        tokenExpiry: config.security.tokenExpiry,
        bcryptRounds: config.security.bcryptRounds
      }
    };

    res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    logger.error('Error getting settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get settings'
    });
  }
});

// Get trading settings
router.get('/trading', async (req, res) => {
  try {
    const tradingSettings = {
      defaultStrategy: config.trading.defaultStrategy,
      riskPercentage: config.trading.riskPercentage,
      maxPositions: config.trading.maxPositions,
      minBalance: config.trading.minBalance,
      defaultTimeframe: config.trading.defaultTimeframe,
      supportedTimeframes: config.trading.supportedTimeframes,
      maxOrderSize: config.trading.maxOrderSize,
      minOrderSize: config.trading.minOrderSize
    };

    res.json({
      success: true,
      data: tradingSettings
    });
  } catch (error) {
    logger.error('Error getting trading settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get trading settings'
    });
  }
});

// Update trading settings
router.put('/trading', async (req, res) => {
  try {
    const updates = req.body;
    
    // Validate updates
    const allowedFields = [
      'defaultStrategy',
      'riskPercentage',
      'maxPositions',
      'minBalance',
      'defaultTimeframe'
    ];
    
    const validUpdates = {};
    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        validUpdates[key] = value;
      }
    }
    
    // Update config (in a real implementation, this would persist to database)
    Object.assign(config.trading, validUpdates);
    
    res.json({
      success: true,
      message: 'Trading settings updated',
      data: validUpdates,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error updating trading settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update trading settings'
    });
  }
});

// Get strategy settings
router.get('/strategies', async (req, res) => {
  try {
    res.json({
      success: true,
      data: config.strategies
    });
  } catch (error) {
    logger.error('Error getting strategy settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get strategy settings'
    });
  }
});

// Update strategy settings
router.put('/strategies/:strategy', async (req, res) => {
  try {
    const { strategy } = req.params;
    const updates = req.body;
    
    if (!config.strategies[strategy]) {
      return res.status(404).json({
        success: false,
        error: 'Strategy not found'
      });
    }
    
    // Update strategy configuration
    Object.assign(config.strategies[strategy], updates);
    
    res.json({
      success: true,
      message: `Strategy ${strategy} settings updated`,
      data: config.strategies[strategy],
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error updating strategy settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update strategy settings'
    });
  }
});

// Get monitoring settings
router.get('/monitoring', async (req, res) => {
  try {
    const monitoringSettings = {
      logLevel: config.monitoring.logLevel,
      enableTelegram: config.monitoring.enableTelegram,
      telegramBotToken: config.monitoring.telegramBotToken ? '***' : null,
      telegramChatId: config.monitoring.telegramChatId,
      enableEmail: config.monitoring.enableEmail,
      emailService: config.monitoring.emailService,
      emailUser: config.monitoring.emailUser
    };

    res.json({
      success: true,
      data: monitoringSettings
    });
  } catch (error) {
    logger.error('Error getting monitoring settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get monitoring settings'
    });
  }
});

// Update monitoring settings
router.put('/monitoring', async (req, res) => {
  try {
    const updates = req.body;
    
    // Validate updates
    const allowedFields = [
      'logLevel',
      'enableTelegram',
      'telegramBotToken',
      'telegramChatId',
      'enableEmail',
      'emailService',
      'emailUser',
      'emailPassword'
    ];
    
    const validUpdates = {};
    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        validUpdates[key] = value;
      }
    }
    
    // Update config
    Object.assign(config.monitoring, validUpdates);
    
    res.json({
      success: true,
      message: 'Monitoring settings updated',
      data: validUpdates,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error updating monitoring settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update monitoring settings'
    });
  }
});

// Get security settings
router.get('/security', async (req, res) => {
  try {
    const securitySettings = {
      tokenExpiry: config.security.tokenExpiry,
      bcryptRounds: config.security.bcryptRounds,
      enableRateLimit: config.server.cors ? true : false
    };

    res.json({
      success: true,
      data: securitySettings
    });
  } catch (error) {
    logger.error('Error getting security settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get security settings'
    });
  }
});

// Update security settings
router.put('/security', async (req, res) => {
  try {
    const updates = req.body;
    
    // Validate updates
    const allowedFields = [
      'tokenExpiry',
      'bcryptRounds'
    ];
    
    const validUpdates = {};
    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        validUpdates[key] = value;
      }
    }
    
    // Update config
    Object.assign(config.security, validUpdates);
    
    res.json({
      success: true,
      message: 'Security settings updated',
      data: validUpdates,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error updating security settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update security settings'
    });
  }
});

// Reset settings to default
router.post('/reset', async (req, res) => {
  try {
    const { section } = req.body;
    
    if (section === 'trading') {
      // Reset trading settings to default
      config.trading.defaultStrategy = 'mean_reversion';
      config.trading.riskPercentage = 2.0;
      config.trading.maxPositions = 5;
      config.trading.minBalance = 1000;
    } else if (section === 'strategies') {
      // Reset strategy settings to default
      config.strategies.meanReversion.enabled = true;
      config.strategies.momentum.enabled = true;
      config.strategies.arbitrage.enabled = true;
      config.strategies.grid.enabled = true;
    } else if (section === 'monitoring') {
      // Reset monitoring settings to default
      config.monitoring.logLevel = 'info';
      config.monitoring.enableTelegram = false;
      config.monitoring.enableEmail = false;
    } else {
      return res.status(400).json({
        success: false,
        error: 'Invalid section specified'
      });
    }
    
    res.json({
      success: true,
      message: `${section} settings reset to default`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error resetting settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reset settings'
    });
  }
});

// Export settings
router.get('/export', async (req, res) => {
  try {
    const exportData = {
      trading: config.trading,
      strategies: config.strategies,
      monitoring: {
        logLevel: config.monitoring.logLevel,
        enableTelegram: config.monitoring.enableTelegram,
        enableEmail: config.monitoring.enableEmail
      },
      security: {
        tokenExpiry: config.security.tokenExpiry,
        bcryptRounds: config.security.bcryptRounds
      },
      exportedAt: new Date().toISOString()
    };

    res.json({
      success: true,
      data: exportData
    });
  } catch (error) {
    logger.error('Error exporting settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export settings'
    });
  }
});

module.exports = router;


