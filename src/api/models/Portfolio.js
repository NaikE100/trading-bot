const mongoose = require('mongoose');

const portfolioSchema = new mongoose.Schema({
  // Portfolio identification
  portfolioId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    default: 'Main Portfolio'
  },
  
  // Portfolio balances
  balances: {
    total: {
      type: Number,
      required: true,
      default: 0
    },
    available: {
      type: Number,
      required: true,
      default: 0
    },
    locked: {
      type: Number,
      required: true,
      default: 0
    },
    currencies: [{
      currency: {
        type: String,
        required: true
      },
      amount: {
        type: Number,
        required: true
      },
      available: {
        type: Number,
        required: true
      },
      locked: {
        type: Number,
        required: true
      }
    }]
  },
  
  // Performance metrics
  performance: {
    totalPnl: {
      type: Number,
      default: 0
    },
    dailyPnl: {
      type: Number,
      default: 0
    },
    weeklyPnl: {
      type: Number,
      default: 0
    },
    monthlyPnl: {
      type: Number,
      default: 0
    },
    yearlyPnl: {
      type: Number,
      default: 0
    },
    totalReturn: {
      type: Number,
      default: 0
    },
    dailyReturn: {
      type: Number,
      default: 0
    },
    weeklyReturn: {
      type: Number,
      default: 0
    },
    monthlyReturn: {
      type: Number,
      default: 0
    },
    yearlyReturn: {
      type: Number,
      default: 0
    }
  },
  
  // Risk metrics
  riskMetrics: {
    maxDrawdown: {
      type: Number,
      default: 0
    },
    sharpeRatio: {
      type: Number,
      default: 0
    },
    sortinoRatio: {
      type: Number,
      default: 0
    },
    calmarRatio: {
      type: Number,
      default: 0
    },
    var95: {
      type: Number,
      default: 0
    },
    var99: {
      type: Number,
      default: 0
    },
    exposure: {
      type: Number,
      default: 0
    },
    leverage: {
      type: Number,
      default: 1
    }
  },
  
  // Trading statistics
  statistics: {
    totalTrades: {
      type: Number,
      default: 0
    },
    winningTrades: {
      type: Number,
      default: 0
    },
    losingTrades: {
      type: Number,
      default: 0
    },
    winRate: {
      type: Number,
      default: 0
    },
    avgWin: {
      type: Number,
      default: 0
    },
    avgLoss: {
      type: Number,
      default: 0
    },
    profitFactor: {
      type: Number,
      default: 0
    },
    expectancy: {
      type: Number,
      default: 0
    },
    maxConsecutiveWins: {
      type: Number,
      default: 0
    },
    maxConsecutiveLosses: {
      type: Number,
      default: 0
    }
  },
  
  // Active positions
  positions: [{
    positionId: {
      type: String,
      required: true
    },
    symbol: {
      type: String,
      required: true
    },
    side: {
      type: String,
      enum: ['long', 'short'],
      required: true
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
      required: true
    },
    unrealizedPnl: {
      type: Number,
      default: 0
    },
    percentage: {
      type: Number,
      default: 0
    }
  }],
  
  // Strategy allocation
  strategyAllocation: [{
    strategy: {
      type: String,
      required: true
    },
    allocation: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    performance: {
      pnl: {
        type: Number,
        default: 0
      },
      return: {
        type: Number,
        default: 0
      },
      trades: {
        type: Number,
        default: 0
      },
      winRate: {
        type: Number,
        default: 0
      }
    }
  }],
  
  // Historical data
  historicalData: [{
    date: {
      type: Date,
      required: true
    },
    balance: {
      type: Number,
      required: true
    },
    pnl: {
      type: Number,
      required: true
    },
    return: {
      type: Number,
      required: true
    },
    drawdown: {
      type: Number,
      required: true
    }
  }],
  
  // Settings
  settings: {
    riskPercentage: {
      type: Number,
      default: 2.0
    },
    maxPositions: {
      type: Number,
      default: 5
    },
    rebalanceFrequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
      default: 'daily'
    },
    autoRebalance: {
      type: Boolean,
      default: true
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
// Note: portfolioId already has { unique: true, index: true } on the field definition above
portfolioSchema.index({ createdAt: -1 });

// Virtual for total return percentage
portfolioSchema.virtual('totalReturnPercentage').get(function() {
  if (this.balances.total === 0) return 0;
  return (this.performance.totalPnl / this.balances.total) * 100;
});

// Virtual for current drawdown
portfolioSchema.virtual('currentDrawdown').get(function() {
  if (this.historicalData.length === 0) return 0;
  
  const peak = Math.max(...this.historicalData.map(d => d.balance));
  const current = this.balances.total;
  
  return ((peak - current) / peak) * 100;
});

// Pre-save middleware
portfolioSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Calculate win rate
  if (this.statistics.totalTrades > 0) {
    this.statistics.winRate = (this.statistics.winningTrades / this.statistics.totalTrades) * 100;
  }
  
  // Calculate profit factor
  if (this.statistics.avgLoss !== 0) {
    this.statistics.profitFactor = this.statistics.avgWin / Math.abs(this.statistics.avgLoss);
  }
  
  // Calculate expectancy
  this.statistics.expectancy = (this.statistics.winRate / 100) * this.statistics.avgWin - 
    ((100 - this.statistics.winRate) / 100) * Math.abs(this.statistics.avgLoss);
  
  next();
});

// Static methods
portfolioSchema.statics.getPortfolioById = function(portfolioId) {
  return this.findOne({ portfolioId });
};

portfolioSchema.statics.getPerformanceHistory = function(portfolioId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  return this.findOne({ portfolioId })
    .select('historicalData')
    .then(portfolio => {
      if (!portfolio) return null;
      
      return portfolio.historicalData
        .filter(data => data.date >= startDate)
        .sort((a, b) => a.date - b.date);
    });
};

portfolioSchema.statics.getTopPerformers = function(limit = 10) {
  return this.find()
    .sort({ 'performance.totalReturn': -1 })
    .limit(limit);
};

// Instance methods
portfolioSchema.methods.updateBalance = function(newBalance) {
  const oldBalance = this.balances.total;
  this.balances.total = newBalance;
  
  // Calculate daily PnL
  this.performance.dailyPnl = newBalance - oldBalance;
  
  // Add to historical data
  this.historicalData.push({
    date: new Date(),
    balance: newBalance,
    pnl: this.performance.dailyPnl,
    return: this.performance.dailyPnl / oldBalance * 100,
    drawdown: this.currentDrawdown
  });
  
  // Keep only last 365 days of historical data
  if (this.historicalData.length > 365) {
    this.historicalData = this.historicalData.slice(-365);
  }
  
  return this.save();
};

portfolioSchema.methods.addPosition = function(position) {
  this.positions.push({
    positionId: position.positionId,
    symbol: position.symbol,
    side: position.side,
    size: position.size,
    entryPrice: position.entryPrice,
    currentPrice: position.currentPrice,
    unrealizedPnl: position.unrealizedPnl,
    percentage: (position.size * position.currentPrice / this.balances.total) * 100
  });
  
  return this.save();
};

portfolioSchema.methods.removePosition = function(positionId) {
  this.positions = this.positions.filter(p => p.positionId !== positionId);
  return this.save();
};

portfolioSchema.methods.updatePosition = function(positionId, updates) {
  const position = this.positions.find(p => p.positionId === positionId);
  if (position) {
    Object.assign(position, updates);
  }
  return this.save();
};

portfolioSchema.methods.rebalance = function() {
  // Implementation for portfolio rebalancing
  // This would involve adjusting position sizes based on strategy allocation
  return this.save();
};

portfolioSchema.methods.calculateRiskMetrics = function() {
  // Calculate various risk metrics
  const returns = this.historicalData.map(d => d.return);
  
  if (returns.length < 2) return this;
  
  // Calculate Sharpe ratio
  const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
  const stdDev = Math.sqrt(variance);
  
  this.riskMetrics.sharpeRatio = stdDev > 0 ? avgReturn / stdDev : 0;
  
  // Calculate max drawdown
  let peak = this.historicalData[0].balance;
  let maxDD = 0;
  
  for (const data of this.historicalData) {
    if (data.balance > peak) {
      peak = data.balance;
    }
    const drawdown = ((peak - data.balance) / peak) * 100;
    if (drawdown > maxDD) {
      maxDD = drawdown;
    }
  }
  
  this.riskMetrics.maxDrawdown = maxDD;
  
  return this.save();
};

module.exports = mongoose.model('Portfolio', portfolioSchema);


