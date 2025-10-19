
const mongoose = require('mongoose');
const config = require('../config/config');
const Trade = require('../src/api/models/Trade');
const Position = require('../src/api/models/Position');
const Portfolio = require('../src/api/models/Portfolio');

async function createSampleData() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(config.database.mongodb.uri, config.database.mongodb.options);
    
    console.log('Creating sample data...');
    
    // Create sample portfolio
    const portfolio = new Portfolio({
      portfolioId: 'main-portfolio',
      name: 'Main Portfolio',
      balances: {
        total: 10000,
        available: 8000,
        locked: 2000,
        currencies: [
          { currency: 'USDT', amount: 10000, available: 8000, locked: 2000 }
        ]
      }
    });
    await portfolio.save();
    console.log('✓ Sample portfolio created');
    
    // Create sample trades
    const sampleTrades = [
      {
        tradeId: 'trade-001',
        orderId: 'order-001',
        exchange: 'binance',
        symbol: 'BTC/USDT',
        side: 'buy',
        type: 'market',
        amount: 0.1,
        price: 45000,
        filledAmount: 0.1,
        averagePrice: 45000,
        status: 'filled',
        timestamp: new Date(Date.now() - 86400000), // 1 day ago
        strategy: 'mean_reversion',
        fees: 4.5,
        pnl: 0
      },
      {
        tradeId: 'trade-002',
        orderId: 'order-002',
        exchange: 'binance',
        symbol: 'ETH/USDT',
        side: 'buy',
        type: 'market',
        amount: 1.0,
        price: 3000,
        filledAmount: 1.0,
        averagePrice: 3000,
        status: 'filled',
        timestamp: new Date(Date.now() - 172800000), // 2 days ago
        strategy: 'momentum',
        fees: 3.0,
        pnl: 0
      }
    ];
    
    for (const tradeData of sampleTrades) {
      const trade = new Trade(tradeData);
      await trade.save();
    }
    console.log('✓ Sample trades created');
    
    // Create sample positions
    const samplePositions = [
      {
        positionId: 'pos-001',
        symbol: 'BTC/USDT',
        exchange: 'binance',
        side: 'long',
        size: 0.1,
        entryPrice: 45000,
        currentPrice: 46000,
        status: 'open',
        openedAt: new Date(Date.now() - 86400000),
        strategy: 'mean_reversion',
        stopLoss: 42000,
        takeProfit: 48000,
        maxRisk: 200
      }
    ];
    
    for (const positionData of samplePositions) {
      const position = new Position(positionData);
      await position.save();
    }
    console.log('✓ Sample positions created');
    
    console.log('✓ Sample data creation complete');
    process.exit(0);
  } catch (error) {
    console.error('✗ Sample data creation failed:', error);
    process.exit(1);
  }
}

createSampleData();
