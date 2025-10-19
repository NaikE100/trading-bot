const express = require('express');
const router = express.Router();
const Trade = require('../models/Trade');
const Position = require('../models/Position');
const Portfolio = require('../models/Portfolio');
const logger = require('../../utils/logger');

// Get overall analytics
router.get('/overview', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    // Get trade metrics
    const tradeMetrics = await Trade.getPerformanceMetrics(start, end);
    
    // Get position metrics
    const positionMetrics = await Position.getPerformanceMetrics(start, end);
    
    // Get portfolio data
    const portfolio = await Portfolio.findOne({ portfolioId: 'main-portfolio' });
    
    const analytics = {
      period: {
        start: start,
        end: end
      },
      trades: tradeMetrics[0] || {
        totalTrades: 0,
        totalPnl: 0,
        totalFees: 0,
        avgPnl: 0,
        winningTrades: 0,
        losingTrades: 0
      },
      positions: positionMetrics[0] || {
        totalPositions: 0,
        openPositions: 0,
        closedPositions: 0,
        totalRealizedPnl: 0,
        totalUnrealizedPnl: 0,
        avgRealizedPnl: 0,
        winningPositions: 0,
        losingPositions: 0
      },
      portfolio: portfolio ? {
        totalValue: portfolio.balances.total,
        availableBalance: portfolio.balances.available,
        lockedBalance: portfolio.balances.locked,
        totalReturn: portfolio.performance.totalReturn,
        maxDrawdown: portfolio.riskMetrics.maxDrawdown,
        sharpeRatio: portfolio.riskMetrics.sharpeRatio
      } : null
    };

    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    logger.error('Error getting analytics overview:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get analytics overview'
    });
  }
});

// Get performance chart data
router.get('/performance/chart', async (req, res) => {
  try {
    const { startDate, endDate, interval = 'daily' } = req.query;
    
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    // Get historical portfolio data
    const portfolio = await Portfolio.findOne({ portfolioId: 'main-portfolio' });
    
    if (!portfolio || !portfolio.historicalData) {
      return res.json({
        success: true,
        data: []
      });
    }

    // Filter and format historical data
    const chartData = portfolio.historicalData
      .filter(data => data.date >= start && data.date <= end)
      .map(data => ({
        date: data.date,
        balance: data.balance,
        pnl: data.pnl,
        return: data.return,
        drawdown: data.drawdown
      }))
      .sort((a, b) => a.date - b.date);

    res.json({
      success: true,
      data: chartData
    });
  } catch (error) {
    logger.error('Error getting performance chart data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get performance chart data'
    });
  }
});

// Get risk metrics
router.get('/risk/metrics', async (req, res) => {
  try {
    const portfolio = await Portfolio.findOne({ portfolioId: 'main-portfolio' });
    
    if (!portfolio) {
      return res.status(404).json({
        success: false,
        error: 'Portfolio not found'
      });
    }

    const riskMetrics = {
      maxDrawdown: portfolio.riskMetrics.maxDrawdown,
      sharpeRatio: portfolio.riskMetrics.sharpeRatio,
      sortinoRatio: portfolio.riskMetrics.sortinoRatio,
      calmarRatio: portfolio.riskMetrics.calmarRatio,
      var95: portfolio.riskMetrics.var95,
      var99: portfolio.riskMetrics.var99,
      exposure: portfolio.riskMetrics.exposure,
      leverage: portfolio.riskMetrics.leverage
    };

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

// Get strategy performance comparison
router.get('/strategies/performance', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    const strategyPerformance = await Trade.aggregate([
      {
        $match: {
          timestamp: { $gte: start, $lte: end },
          status: 'filled'
        }
      },
      {
        $group: {
          _id: '$strategy',
          totalTrades: { $sum: 1 },
          totalPnl: { $sum: '$realizedPnl' },
          avgPnl: { $avg: '$realizedPnl' },
          winningTrades: {
            $sum: { $cond: [{ $gt: ['$realizedPnl', 0] }, 1, 0] }
          },
          losingTrades: {
            $sum: { $cond: [{ $lt: ['$realizedPnl', 0] }, 1, 0] }
          },
          totalVolume: { $sum: { $multiply: ['$amount', '$price'] } }
        }
      },
      {
        $addFields: {
          winRate: {
            $cond: [
              { $gt: ['$totalTrades', 0] },
              { $multiply: [{ $divide: ['$winningTrades', '$totalTrades'] }, 100] },
              0
            ]
          },
          profitFactor: {
            $cond: [
              { $gt: ['$losingTrades', 0] },
              { $divide: ['$winningTrades', '$losingTrades'] },
              0
            ]
          }
        }
      }
    ]);

    res.json({
      success: true,
      data: strategyPerformance
    });
  } catch (error) {
    logger.error('Error getting strategy performance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get strategy performance'
    });
  }
});

// Get market analysis
router.get('/market/analysis', async (req, res) => {
  try {
    const { symbol } = req.query;
    
    if (!symbol) {
      return res.status(400).json({
        success: false,
        error: 'Symbol parameter is required'
      });
    }

    // Get recent trades for the symbol
    const recentTrades = await Trade.find({ symbol })
      .sort({ timestamp: -1 })
      .limit(100);

    // Calculate basic market metrics
    const totalVolume = recentTrades.reduce((sum, trade) => sum + (trade.amount * trade.price), 0);
    const avgPrice = recentTrades.reduce((sum, trade) => sum + trade.price, 0) / recentTrades.length;
    const priceVolatility = calculateVolatility(recentTrades.map(t => t.price));
    
    const analysis = {
      symbol,
      totalTrades: recentTrades.length,
      totalVolume,
      avgPrice,
      volatility: priceVolatility,
      lastTrade: recentTrades[0] || null,
      priceRange: {
        high: Math.max(...recentTrades.map(t => t.price)),
        low: Math.min(...recentTrades.map(t => t.price))
      }
    };

    res.json({
      success: true,
      data: analysis
    });
  } catch (error) {
    logger.error('Error getting market analysis:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get market analysis'
    });
  }
});

// Get daily performance
router.get('/daily/performance', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const dailyPerformance = await Trade.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate },
          status: 'filled'
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$timestamp' },
            month: { $month: '$timestamp' },
            day: { $dayOfMonth: '$timestamp' }
          },
          totalTrades: { $sum: 1 },
          totalPnl: { $sum: '$realizedPnl' },
          totalVolume: { $sum: { $multiply: ['$amount', '$price'] } },
          winningTrades: {
            $sum: { $cond: [{ $gt: ['$realizedPnl', 0] }, 1, 0] }
          }
        }
      },
      {
        $addFields: {
          date: {
            $dateFromParts: {
              year: '$_id.year',
              month: '$_id.month',
              day: '$_id.day'
            }
          },
          winRate: {
            $cond: [
              { $gt: ['$totalTrades', 0] },
              { $multiply: [{ $divide: ['$winningTrades', '$totalTrades'] }, 100] },
              0
            ]
          }
        }
      },
      {
        $sort: { date: 1 }
      }
    ]);

    res.json({
      success: true,
      data: dailyPerformance
    });
  } catch (error) {
    logger.error('Error getting daily performance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get daily performance'
    });
  }
});

// Helper function to calculate volatility
function calculateVolatility(prices) {
  if (prices.length < 2) return 0;
  
  const mean = prices.reduce((sum, price) => sum + price, 0) / prices.length;
  const variance = prices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / prices.length;
  
  return Math.sqrt(variance) / mean;
}

module.exports = router;


