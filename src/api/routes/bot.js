const express = require('express');
const router = express.Router();
const logger = require('../../utils/logger');

// Bot control endpoints
router.get('/status', async (req, res) => {
  try {
    // Get bot status from global bot instance
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    const status = bot.getStatus();
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    logger.error('Error getting bot status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get bot status'
    });
  }
});

router.post('/start', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    if (bot.isRunning) {
      return res.status(400).json({
        success: false,
        error: 'Bot is already running'
      });
    }

    await bot.start();
    
    logger.info('Bot started via API');
    res.json({
      success: true,
      message: 'Bot started successfully',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error starting bot:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to start bot: ' + error.message
    });
  }
});

router.post('/stop', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    if (!bot.isRunning) {
      return res.status(400).json({
        success: false,
        error: 'Bot is not running'
      });
    }

    await bot.stop();
    
    logger.info('Bot stopped via API');
    res.json({
      success: true,
      message: 'Bot stopped successfully',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error stopping bot:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to stop bot: ' + error.message
    });
  }
});

router.post('/pause', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    if (!bot.isRunning) {
      return res.status(400).json({
        success: false,
        error: 'Bot is not running'
      });
    }

    // Pause trading but keep monitoring
    await bot.pause();
    
    logger.info('Bot paused via API');
    res.json({
      success: true,
      message: 'Bot paused successfully',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error pausing bot:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to pause bot: ' + error.message
    });
  }
});

router.post('/resume', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    if (bot.isRunning) {
      return res.status(400).json({
        success: false,
        error: 'Bot is already running'
      });
    }

    await bot.resume();
    
    logger.info('Bot resumed via API');
    res.json({
      success: true,
      message: 'Bot resumed successfully',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error resuming bot:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to resume bot: ' + error.message
    });
  }
});

router.get('/performance', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    const performance = bot.getPerformance();
    res.json({
      success: true,
      data: performance
    });
  } catch (error) {
    logger.error('Error getting bot performance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get bot performance'
    });
  }
});

router.get('/risk', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    const riskMetrics = bot.getRiskMetrics();
    res.json({
      success: true,
      data: riskMetrics
    });
  } catch (error) {
    logger.error('Error getting risk metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get risk metrics'
    });
  }
});

router.post('/emergency-stop', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    // Emergency stop - close all positions immediately
    await bot.emergencyStop();
    
    logger.warn('Emergency stop triggered via API');
    res.json({
      success: true,
      message: 'Emergency stop executed - all positions closed',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error executing emergency stop:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to execute emergency stop: ' + error.message
    });
  }
});

router.get('/logs', async (req, res) => {
  try {
    const { level = 'info', limit = 100 } = req.query;
    
    // This would typically read from log files or a log database
    // For now, return a placeholder response
    res.json({
      success: true,
      data: {
        logs: [],
        level,
        limit: parseInt(limit),
        message: 'Log retrieval not implemented yet'
      }
    });
  } catch (error) {
    logger.error('Error getting bot logs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get bot logs'
    });
  }
});

module.exports = router;


