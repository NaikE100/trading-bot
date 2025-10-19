const express = require('express');
const router = express.Router();
const Trade = require('../models/Trade');
const logger = require('../../utils/logger');

// Get all trades
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 50, 
      symbol, 
      strategy, 
      status,
      startDate,
      endDate 
    } = req.query;

    const query = {};
    
    if (symbol) query.symbol = symbol;
    if (strategy) query.strategy = strategy;
    if (status) query.status = status;
    
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const trades = await Trade.find(query)
      .sort({ timestamp: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Trade.countDocuments(query);

    res.json({
      success: true,
      data: {
        trades,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    logger.error('Error getting trades:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get trades'
    });
  }
});

// Get trade by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const trade = await Trade.findOne({ tradeId: id });
    
    if (!trade) {
      return res.status(404).json({
        success: false,
        error: 'Trade not found'
      });
    }

    res.json({
      success: true,
      data: trade
    });
  } catch (error) {
    logger.error('Error getting trade:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get trade'
    });
  }
});

// Get trades by symbol
router.get('/symbol/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { limit = 100 } = req.query;

    const trades = await Trade.find({ symbol })
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: trades
    });
  } catch (error) {
    logger.error('Error getting trades by symbol:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get trades by symbol'
    });
  }
});

// Get trades by strategy
router.get('/strategy/:strategy', async (req, res) => {
  try {
    const { strategy } = req.params;
    const { limit = 100 } = req.query;

    const trades = await Trade.find({ strategy })
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: trades
    });
  } catch (error) {
    logger.error('Error getting trades by strategy:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get trades by strategy'
    });
  }
});

// Get performance metrics
router.get('/performance/metrics', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
    const end = endDate ? new Date(endDate) : new Date();

    const metrics = await Trade.getPerformanceMetrics(start, end);
    
    res.json({
      success: true,
      data: metrics[0] || {
        totalTrades: 0,
        totalPnl: 0,
        totalFees: 0,
        avgPnl: 0,
        winningTrades: 0,
        losingTrades: 0
      }
    });
  } catch (error) {
    logger.error('Error getting performance metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get performance metrics'
    });
  }
});

// Get recent trades
router.get('/recent/:limit', async (req, res) => {
  try {
    const { limit = 10 } = req.params;

    const trades = await Trade.find()
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: trades
    });
  } catch (error) {
    logger.error('Error getting recent trades:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get recent trades'
    });
  }
});

// Get trade statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 days ago
    const end = endDate ? new Date(endDate) : new Date();

    const stats = await Trade.aggregate([
      {
        $match: {
          timestamp: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: null,
          totalTrades: { $sum: 1 },
          totalVolume: { $sum: { $multiply: ['$amount', '$price'] } },
          totalFees: { $sum: '$fees' },
          totalPnl: { $sum: '$realizedPnl' },
          avgTradeSize: { $avg: { $multiply: ['$amount', '$price'] } },
          winningTrades: {
            $sum: { $cond: [{ $gt: ['$realizedPnl', 0] }, 1, 0] }
          },
          losingTrades: {
            $sum: { $cond: [{ $lt: ['$realizedPnl', 0] }, 1, 0] }
          }
        }
      }
    ]);

    const result = stats[0] || {
      totalTrades: 0,
      totalVolume: 0,
      totalFees: 0,
      totalPnl: 0,
      avgTradeSize: 0,
      winningTrades: 0,
      losingTrades: 0
    };

    // Calculate additional metrics
    result.winRate = result.totalTrades > 0 ? (result.winningTrades / result.totalTrades) * 100 : 0;
    result.profitFactor = result.losingTrades > 0 ? 
      (result.winningTrades * result.avgTradeSize) / (result.losingTrades * result.avgTradeSize) : 0;

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Error getting trade statistics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get trade statistics'
    });
  }
});

module.exports = router;


