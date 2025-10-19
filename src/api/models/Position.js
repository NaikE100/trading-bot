const mongoose = require('mongoose');

const positionSchema = new mongoose.Schema({
  // Position identification
  positionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  symbol: {
    type: String,
    required: true,
    index: true
  },
  exchange: {
    type: String,
    required: true,
    enum: ['binance', 'coinbase', 'kraken', 'kucoin', 'okx']
  },
  
  // Position details
  side: {
    type: String,
    required: true,
    enum: ['long', 'short']
  },
  size: {
    type: Number,
    required: true
  },
  entryPrice: {
    type: Number,
    required: true
  },
  currentPrice: {
    type: Number,
    default: 0
  },
  
  // Status and timing
  status: {
    type: String,
    required: true,
    enum: ['open', 'closed', 'partial'],
    default: 'open'
  },
  openedAt: {
    type: Date,
    required: true,
    index: true
  },
  closedAt: {
    type: Date,
    index: true
  },
  
  // Strategy information
  strategy: {
    type: String,
    required: true,
    index: true
  },
  signalId: {
    type: String,
    index: true
  },
  
  // Risk management
  stopLoss: {
    type: Number
  },
  takeProfit: {
    type: Number
  },
  maxRisk: {
    type: Number,
    required: true
  },
  riskRewardRatio: {
    type: Number,
    default: 1
  },
  
  // Financial metrics
  unrealizedPnl: {
    type: Number,
    default: 0
  },
  realizedPnl: {
    type: Number,
    default: 0
  },
  totalFees: {
    type: Number,
    default: 0
  },
  
  // Performance tracking
  maxProfit: {
    type: Number,
    default: 0
  },
  maxLoss: {
    type: Number,
    default: 0
  },
  drawdown: {
    type: Number,
    default: 0
  },
  
  // Market conditions at entry
  marketConditions: {
    volatility: {
      type: Number
    },
    volume: {
      type: Number
    },
    trend: {
      type: String,
      enum: ['bullish', 'bearish', 'sideways']
    },
    support: {
      type: Number
    },
    resistance: {
      type: Number
    }
  },
  
  // AI analysis
  aiAnalysis: {
    entrySignal: {
      strength: {
        type: Number,
        min: 0,
        max: 1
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
    exitSignal: {
      strength: {
        type: Number,
        min: 0,
        max: 1
      },
      confidence: {
        type: Number,
        min: 0,
        max: 1
      },
      reasoning: {
        type: String
      }
    }
  },
  
  // Related trades
  trades: [{
    tradeId: {
      type: String,
      required: true
    },
    side: {
      type: String,
      enum: ['buy', 'sell']
    },
    amount: {
      type: Number,
      required: true
    },
    price: {
      type: Number,
      required: true
    },
    timestamp: {
      type: Date,
      required: true
    }
  }],
  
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
positionSchema.index({ symbol: 1, status: 1 });
positionSchema.index({ strategy: 1, status: 1 });
positionSchema.index({ openedAt: -1 });
positionSchema.index({ exchange: 1, symbol: 1 });

// Virtual for position value
positionSchema.virtual('positionValue').get(function() {
  return this.size * this.currentPrice;
});

// Virtual for entry value
positionSchema.virtual('entryValue').get(function() {
  return this.size * this.entryPrice;
});

// Virtual for profit/loss percentage
positionSchema.virtual('pnlPercentage').get(function() {
  if (this.entryPrice === 0) return 0;
  const priceDiff = this.currentPrice - this.entryPrice;
  return (priceDiff / this.entryPrice) * 100;
});

// Virtual for days held
positionSchema.virtual('daysHeld').get(function() {
  if (this.status === 'closed' && this.closedAt) {
    return Math.ceil((this.closedAt - this.openedAt) / (1000 * 60 * 60 * 24));
  }
  return Math.ceil((new Date() - this.openedAt) / (1000 * 60 * 60 * 24));
});

// Pre-save middleware
positionSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Update unrealized PnL
  if (this.status === 'open' && this.currentPrice > 0) {
    const priceDiff = this.currentPrice - this.entryPrice;
    this.unrealizedPnl = this.side === 'long' 
      ? priceDiff * this.size 
      : -priceDiff * this.size;
  }
  
  next();
});

// Static methods
positionSchema.statics.getOpenPositions = function() {
  return this.find({ status: 'open' }).sort({ openedAt: -1 });
};

positionSchema.statics.getPositionsByStrategy = function(strategy) {
  return this.find({ strategy }).sort({ openedAt: -1 });
};

positionSchema.statics.getPositionsBySymbol = function(symbol) {
  return this.find({ symbol }).sort({ openedAt: -1 });
};

positionSchema.statics.getPerformanceMetrics = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        openedAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: null,
        totalPositions: { $sum: 1 },
        openPositions: {
          $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] }
        },
        closedPositions: {
          $sum: { $cond: [{ $eq: ['$status', 'closed'] }, 1, 0] }
        },
        totalRealizedPnl: { $sum: '$realizedPnl' },
        totalUnrealizedPnl: { $sum: '$unrealizedPnl' },
        avgRealizedPnl: { $avg: '$realizedPnl' },
        winningPositions: {
          $sum: { $cond: [{ $gt: ['$realizedPnl', 0] }, 1, 0] }
        },
        losingPositions: {
          $sum: { $cond: [{ $lt: ['$realizedPnl', 0] }, 1, 0] }
        }
      }
    }
  ]);
};

// Instance methods
positionSchema.methods.updateCurrentPrice = function(price) {
  this.currentPrice = price;
  
  // Update unrealized PnL
  if (this.status === 'open') {
    const priceDiff = price - this.entryPrice;
    this.unrealizedPnl = this.side === 'long' 
      ? priceDiff * this.size 
      : -priceDiff * this.size;
  }
  
  return this.save();
};

positionSchema.methods.closePosition = function(exitPrice) {
  this.status = 'closed';
  this.closedAt = new Date();
  this.currentPrice = exitPrice;
  
  // Calculate final realized PnL
  const priceDiff = exitPrice - this.entryPrice;
  this.realizedPnl = this.side === 'long' 
    ? priceDiff * this.size 
    : -priceDiff * this.size;
  
  return this.save();
};

positionSchema.methods.addTrade = function(tradeData) {
  this.trades.push(tradeData);
  return this.save();
};

positionSchema.methods.isProfitable = function() {
  return this.realizedPnl > 0;
};

positionSchema.methods.shouldStopLoss = function() {
  if (!this.stopLoss) return false;
  
  if (this.side === 'long') {
    return this.currentPrice <= this.stopLoss;
  } else {
    return this.currentPrice >= this.stopLoss;
  }
};

positionSchema.methods.shouldTakeProfit = function() {
  if (!this.takeProfit) return false;
  
  if (this.side === 'long') {
    return this.currentPrice >= this.takeProfit;
  } else {
    return this.currentPrice <= this.takeProfit;
  }
};

module.exports = mongoose.model('Position', positionSchema);


