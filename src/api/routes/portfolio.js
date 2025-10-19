const express = require('express');
const router = express.Router();
const logger = require('../../utils/logger');

// Get portfolio overview
router.get('/', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    const portfolio = bot.portfolioManager;
    const balances = portfolio.getBalances();
    const positions = portfolio.getPositions();
    const performance = portfolio.getPerformance();

    res.json({
      success: true,
      data: {
        balances,
        positions,
        performance,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Error getting portfolio overview:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get portfolio overview'
    });
  }
});

// Get portfolio performance
router.get('/performance', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    const performance = bot.portfolioManager.getPerformance();
    
    res.json({
      success: true,
      data: performance
    });
  } catch (error) {
    logger.error('Error getting portfolio performance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get portfolio performance'
    });
  }
});

// Get active positions
router.get('/positions', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    const positions = bot.portfolioManager.getPositions();
    
    res.json({
      success: true,
      data: positions
    });
  } catch (error) {
    logger.error('Error getting positions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get positions'
    });
  }
});

// Get balances
router.get('/balances', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    const balances = bot.portfolioManager.getBalances();
    
    res.json({
      success: true,
      data: balances
    });
  } catch (error) {
    logger.error('Error getting balances:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get balances'
    });
  }
});

// Rebalance portfolio
router.post('/rebalance', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    await bot.portfolioManager.rebalance();
    
    res.json({
      success: true,
      message: 'Portfolio rebalancing initiated',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error rebalancing portfolio:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to rebalance portfolio'
    });
  }
});

module.exports = router;


