const mongoose = require('mongoose');

const tradeSchema = new mongoose.Schema({
  // Basic trade information
  tradeId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  orderId: {
    type: String,
    required: true,
    index: true
  },
  exchange: {
    type: String,
    required: true,
    enum: ['binance', 'coinbase', 'kraken', 'kucoin', 'okx']
  },
  
  // Trading details
  symbol: {
    type: String,
    required: true,
    index: true
  },
  side: {
    type: String,
    required: true,
    enum: ['buy', 'sell']
  },
  type: {
    type: String,
    required: true,
    enum: ['market', 'limit', 'stop', 'stop_limit']
  },
  amount: {
    type: Number,
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  filledAmount: {
    type: Number,
    default: 0
  },
  averagePrice: {
    type: Number,
    default: 0
  },
  
  // Status and timing
  status: {
    type: String,
    required: true,
    enum: ['pending', 'open', 'filled', 'cancelled', 'rejected', 'expired'],
    default: 'pending'
  },
  timestamp: {
    type: Date,
    required: true,
    index: true
  },
  filledAt: {
    type: Date,
    index: true
  },
  
  // Strategy and risk information
  strategy: {
    type: String,
    required: true,
    index: true
  },
  signalId: {
    type: String,
    index: true
  },
  riskScore: {
    type: Number,
    min: 0,
    max: 10
  },
  
  // Financial metrics
  fees: {
    type: Number,
    default: 0
  },
  pnl: {
    type: Number,
    default: 0
  },
  realizedPnl: {
    type: Number,
    default: 0
  },
  
  // Market conditions
  marketCap: {
    type: Number
  },
  volume24h: {
    type: Number
  },
  volatility: {
    type: Number
  },
  
  // AI analysis
  aiAnalysis: {
    sentiment: {
      type: String,
      enum: ['bullish', 'bearish', 'neutral']
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1
    },
    reasoning: {
      type: String
    }
  },
  
  // Metadata
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  
  // Audit fields
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for performance
tradeSchema.index({ exchange: 1, symbol: 1, timestamp: -1 });
tradeSchema.index({ strategy: 1, timestamp: -1 });
tradeSchema.index({ status: 1, timestamp: -1 });
tradeSchema.index({ pnl: -1 });

// Virtual for trade value
tradeSchema.virtual('tradeValue').get(function() {
  return this.amount * this.price;
});

// Virtual for profit/loss percentage
tradeSchema.virtual('pnlPercentage').get(function() {
  if (this.realizedPnl === 0) return 0;
  return (this.realizedPnl / (this.amount * this.price)) * 100;
});

// Pre-save middleware
tradeSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Static methods
tradeSchema.statics.getTradesByStrategy = function(strategy, limit = 100) {
  return this.find({ strategy })
    .sort({ timestamp: -1 })
    .limit(limit);
};

tradeSchema.statics.getTradesBySymbol = function(symbol, limit = 100) {
  return this.find({ symbol })
    .sort({ timestamp: -1 })
    .limit(limit);
};

tradeSchema.statics.getPerformanceMetrics = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        timestamp: { $gte: startDate, $lte: endDate },
        status: 'filled'
      }
    },
    {
      $group: {
        _id: null,
        totalTrades: { $sum: 1 },
        totalPnl: { $sum: '$realizedPnl' },
        totalFees: { $sum: '$fees' },
        avgPnl: { $avg: '$realizedPnl' },
        winningTrades: {
          $sum: { $cond: [{ $gt: ['$realizedPnl', 0] }, 1, 0] }
        },
        losingTrades: {
          $sum: { $cond: [{ $lt: ['$realizedPnl', 0] }, 1, 0] }
        }
      }
    }
  ]);
};

// Instance methods
tradeSchema.methods.calculatePnl = function(currentPrice) {
  if (this.side === 'buy') {
    return (currentPrice - this.averagePrice) * this.filledAmount;
  } else {
    return (this.averagePrice - currentPrice) * this.filledAmount;
  }
};

tradeSchema.methods.isProfitable = function() {
  return this.realizedPnl > 0;
};

module.exports = mongoose.model('Trade', tradeSchema);


