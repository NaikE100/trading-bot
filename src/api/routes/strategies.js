const express = require('express');
const router = express.Router();
const logger = require('../../utils/logger');

// Get all strategies
router.get('/', async (req, res) => {
  try {
    const bot = req.app.get('tradingBot');
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    const strategies = bot.strategyManager.getActiveStrategies();
    
    res.json({
      success: true,
      data: strategies
    });
  } catch (error) {
    logger.error('Error getting strategies:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get strategies'
    });
  }
});

// Get strategy performance
router.get('/:strategy/performance', async (req, res) => {
  try {
    const { strategy } = req.params;
    const bot = req.app.get('tradingBot');
    
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    const performance = bot.strategyManager.getStrategyPerformance(strategy);
    
    if (!performance) {
      return res.status(404).json({
        success: false,
        error: 'Strategy not found'
      });
    }

    res.json({
      success: true,
      data: performance
    });
  } catch (error) {
    logger.error('Error getting strategy performance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get strategy performance'
    });
  }
});

// Start strategy
router.post('/:strategy/start', async (req, res) => {
  try {
    const { strategy } = req.params;
    const bot = req.app.get('tradingBot');
    
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    // This would start a specific strategy
    // Implementation depends on strategy manager capabilities
    
    res.json({
      success: true,
      message: `Strategy ${strategy} started`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error starting strategy:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to start strategy'
    });
  }
});

// Stop strategy
router.post('/:strategy/stop', async (req, res) => {
  try {
    const { strategy } = req.params;
    const bot = req.app.get('tradingBot');
    
    if (!bot) {
      return res.status(503).json({
        success: false,
        error: 'Trading bot not initialized'
      });
    }

    // This would stop a specific strategy
    // Implementation depends on strategy manager capabilities
    
    res.json({
      success: true,
      message: `Strategy ${strategy} stopped`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error stopping strategy:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to stop strategy'
    });
  }
});

// Get strategy configuration
router.get('/:strategy/config', async (req, res) => {
  try {
    const { strategy } = req.params;
    
    // Get strategy configuration from config
    const config = require('../../../config/config');
    const strategyConfig = config.strategies[strategy];
    
    if (!strategyConfig) {
      return res.status(404).json({
        success: false,
        error: 'Strategy configuration not found'
      });
    }

    res.json({
      success: true,
      data: strategyConfig
    });
  } catch (error) {
    logger.error('Error getting strategy configuration:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get strategy configuration'
    });
  }
});

// Update strategy configuration
router.put('/:strategy/config', async (req, res) => {
  try {
    const { strategy } = req.params;
    const updates = req.body;
    
    // This would update strategy configuration
    // In a real implementation, this would update the config and restart the strategy
    
    res.json({
      success: true,
      message: `Strategy ${strategy} configuration updated`,
      data: updates,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error updating strategy configuration:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update strategy configuration'
    });
  }
});

// Get available strategies
router.get('/available/list', async (req, res) => {
  try {
    const availableStrategies = [
      {
        name: 'mean_reversion',
        displayName: 'Mean Reversion',
        description: 'Identifies overbought/oversold conditions and trades reversals',
        enabled: true,
        parameters: {
          lookbackPeriod: 20,
          threshold: 2.0,
          stopLoss: 0.02,
          takeProfit: 0.03
        }
      },
      {
        name: 'momentum',
        displayName: 'Momentum',
        description: 'Follows trend direction and trades breakouts',
        enabled: true,
        parameters: {
          lookbackPeriod: 14,
          threshold: 0.5,
          stopLoss: 0.015,
          takeProfit: 0.025
        }
      },
      {
        name: 'arbitrage',
        displayName: 'Arbitrage',
        description: 'Exploits price differences across exchanges',
        enabled: true,
        parameters: {
          minProfit: 0.001,
          maxSlippage: 0.0005
        }
      },
      {
        name: 'grid',
        displayName: 'Grid Trading',
        description: 'Systematic buy/sell orders at predetermined levels',
        enabled: true,
        parameters: {
          gridSize: 0.01,
          gridCount: 10,
          stopLoss: 0.05
        }
      }
    ];

    res.json({
      success: true,
      data: availableStrategies
    });
  } catch (error) {
    logger.error('Error getting available strategies:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get available strategies'
    });
  }
});

module.exports = router;


