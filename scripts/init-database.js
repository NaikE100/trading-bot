
const mongoose = require('mongoose');
const config = require('../config/config');

async function initializeDatabase() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(config.database.mongodb.uri, config.database.mongodb.options);
    console.log('✓ Connected to MongoDB');
    
    // Create indexes
    console.log('Creating database indexes...');
    
    // Trade indexes
    const Trade = require('../src/api/models/Trade');
    await Trade.collection.createIndex({ exchange: 1, symbol: 1, timestamp: -1 });
    await Trade.collection.createIndex({ strategy: 1, timestamp: -1 });
    await Trade.collection.createIndex({ status: 1, timestamp: -1 });
    console.log('✓ Trade indexes created');
    
    // Position indexes
    const Position = require('../src/api/models/Position');
    await Position.collection.createIndex({ symbol: 1, status: 1 });
    await Position.collection.createIndex({ strategy: 1, status: 1 });
    await Position.collection.createIndex({ openedAt: -1 });
    console.log('✓ Position indexes created');
    
    // Portfolio indexes
    const Portfolio = require('../src/api/models/Portfolio');
    // Field-level index for portfolioId already exists via schema definition (unique + index)
    // Only ensure createdAt index to support sorting by creation time
    await Portfolio.collection.createIndex({ createdAt: -1 });
    console.log('✓ Portfolio indexes created (createdAt)');
    
    console.log('✓ Database initialization complete');
    process.exit(0);
  } catch (error) {
    console.error('✗ Database initialization failed:', error);
    process.exit(1);
  }
}

initializeDatabase();
