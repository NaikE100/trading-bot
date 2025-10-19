const EventEmitter = require('events');
const config = require('../../config/config');
const logger = require('../utils/logger');

class StrategyManager extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.strategies = new Map();
    this.isRunning = false;
    this.marketData = new Map();
  }

  async initialize() {
    try {
      logger.info('Initializing Strategy Manager...');

      // Initialize available strategies
      await this.initializeStrategies();
      
      logger.info('Strategy Manager initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Strategy Manager:', error);
      throw error;
    }
  }

  async initializeStrategies() {
    const strategyConfigs = this.config.strategies;

    // Initialize Mean Reversion Strategy
    if (strategyConfigs.meanReversion.enabled) {
      const meanReversion = new MeanReversionStrategy(strategyConfigs.meanReversion);
      this.strategies.set('mean_reversion', meanReversion);
      logger.info('Mean Reversion strategy initialized');
    }

    // Initialize Momentum Strategy
    if (strategyConfigs.momentum.enabled) {
      const momentum = new MomentumStrategy(strategyConfigs.momentum);
      this.strategies.set('momentum', momentum);
      logger.info('Momentum strategy initialized');
    }

    // Initialize Arbitrage Strategy
    if (strategyConfigs.arbitrage.enabled) {
      const arbitrage = new ArbitrageStrategy(strategyConfigs.arbitrage);
      this.strategies.set('arbitrage', arbitrage);
      logger.info('Arbitrage strategy initialized');
    }

    // Initialize Grid Strategy
    if (strategyConfigs.grid.enabled) {
      const grid = new GridStrategy(strategyConfigs.grid);
      this.strategies.set('grid', grid);
      logger.info('Grid strategy initialized');
    }
  }

  async start() {
    try {
      logger.info('Starting Strategy Manager...');

      // Start all enabled strategies
      for (const [name, strategy] of this.strategies) {
        try {
          await strategy.start();
          logger.info(`Started ${name} strategy`);
        } catch (error) {
          logger.error(`Failed to start ${name} strategy:`, error);
        }
      }

      this.isRunning = true;
      logger.info('Strategy Manager started successfully');
    } catch (error) {
      logger.error('Failed to start Strategy Manager:', error);
      throw error;
    }
  }

  async stop() {
    try {
      logger.info('Stopping Strategy Manager...');

      // Stop all strategies
      for (const [name, strategy] of this.strategies) {
        try {
          await strategy.stop();
          logger.info(`Stopped ${name} strategy`);
        } catch (error) {
          logger.error(`Failed to stop ${name} strategy:`, error);
        }
      }

      this.isRunning = false;
      logger.info('Strategy Manager stopped');
    } catch (error) {
      logger.error('Failed to stop Strategy Manager:', error);
      throw error;
    }
  }

  async updateMarketData(data) {
    try {
      // Update market data for all strategies
      this.marketData.set(data.symbol, data);

      for (const [name, strategy] of this.strategies) {
        try {
          const signal = await strategy.analyze(data);
          if (signal) {
            this.emit('signal', {
              strategy: name,
              symbol: data.symbol,
              side: signal.side,
              amount: signal.amount,
              price: signal.price,
              type: signal.type,
              confidence: signal.confidence,
              timestamp: new Date()
            });
          }
        } catch (error) {
          logger.error(`Error in ${name} strategy:`, error);
        }
      }
    } catch (error) {
      logger.error('Error updating market data:', error);
    }
  }

  getActiveStrategies() {
    return Array.from(this.strategies.keys());
  }

  getStrategyPerformance(strategyName) {
    const strategy = this.strategies.get(strategyName);
    if (!strategy) {
      return null;
    }
    return strategy.getPerformance();
  }
}

// Base Strategy Class
class BaseStrategy {
  constructor(config) {
    this.config = config;
    this.isActive = false;
    this.performance = {
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      totalPnl: 0
    };
  }

  async start() {
    this.isActive = true;
  }

  async stop() {
    this.isActive = false;
  }

  async analyze(marketData) {
    // Override in subclasses
    return null;
  }

  getPerformance() {
    return this.performance;
  }
}

// Mean Reversion Strategy
class MeanReversionStrategy extends BaseStrategy {
  constructor(config) {
    super(config);
    this.lookbackPeriod = config.lookbackPeriod || 20;
    this.threshold = config.threshold || 2.0;
    this.priceHistory = [];
  }

  async analyze(marketData) {
    if (!this.isActive) return null;

    const { symbol, price } = marketData;
    
    // Add price to history
    this.priceHistory.push(price);
    if (this.priceHistory.length > this.lookbackPeriod) {
      this.priceHistory.shift();
    }

    if (this.priceHistory.length < this.lookbackPeriod) {
      return null;
    }

    // Calculate moving average
    const average = this.priceHistory.reduce((sum, p) => sum + p, 0) / this.priceHistory.length;
    const standardDeviation = Math.sqrt(
      this.priceHistory.reduce((sum, p) => sum + Math.pow(p - average, 2), 0) / this.priceHistory.length
    );

    // Calculate z-score
    const zScore = (price - average) / standardDeviation;

    // Generate signals
    if (zScore > this.threshold) {
      return {
        side: 'sell',
        amount: 1,
        price: price,
        type: 'market',
        confidence: Math.min(zScore / this.threshold, 1)
      };
    } else if (zScore < -this.threshold) {
      return {
        side: 'buy',
        amount: 1,
        price: price,
        type: 'market',
        confidence: Math.min(Math.abs(zScore) / this.threshold, 1)
      };
    }

    return null;
  }
}

// Momentum Strategy
class MomentumStrategy extends BaseStrategy {
  constructor(config) {
    super(config);
    this.lookbackPeriod = config.lookbackPeriod || 14;
    this.threshold = config.threshold || 0.5;
    this.priceHistory = [];
  }

  async analyze(marketData) {
    if (!this.isActive) return null;

    const { symbol, price } = marketData;
    
    // Add price to history
    this.priceHistory.push(price);
    if (this.priceHistory.length > this.lookbackPeriod) {
      this.priceHistory.shift();
    }

    if (this.priceHistory.length < this.lookbackPeriod) {
      return null;
    }

    // Calculate momentum
    const oldPrice = this.priceHistory[0];
    const momentum = (price - oldPrice) / oldPrice;

    // Generate signals
    if (momentum > this.threshold) {
      return {
        side: 'buy',
        amount: 1,
        price: price,
        type: 'market',
        confidence: Math.min(momentum / this.threshold, 1)
      };
    } else if (momentum < -this.threshold) {
      return {
        side: 'sell',
        amount: 1,
        price: price,
        type: 'market',
        confidence: Math.min(Math.abs(momentum) / this.threshold, 1)
      };
    }

    return null;
  }
}

// Arbitrage Strategy
class ArbitrageStrategy extends BaseStrategy {
  constructor(config) {
    super(config);
    this.minProfit = config.minProfit || 0.001;
    this.maxSlippage = config.maxSlippage || 0.0005;
  }

  async analyze(marketData) {
    if (!this.isActive) return null;

    // This would require price data from multiple exchanges
    // For now, return null as this is a placeholder
    return null;
  }
}

// Grid Strategy
class GridStrategy extends BaseStrategy {
  constructor(config) {
    super(config);
    this.gridSize = config.gridSize || 0.01;
    this.gridCount = config.gridCount || 10;
    this.gridLevels = [];
    this.basePrice = null;
  }

  async analyze(marketData) {
    if (!this.isActive) return null;

    const { symbol, price } = marketData;

    // Initialize grid levels
    if (!this.basePrice) {
      this.basePrice = price;
      this.initializeGridLevels(price);
    }

    // Check for grid level hits
    for (const level of this.gridLevels) {
      if (Math.abs(price - level.price) < this.gridSize * level.price) {
        return {
          side: level.side,
          amount: level.amount,
          price: level.price,
          type: 'limit',
          confidence: 1.0
        };
      }
    }

    return null;
  }

  initializeGridLevels(basePrice) {
    this.gridLevels = [];
    
    for (let i = 1; i <= this.gridCount; i++) {
      // Buy levels below base price
      this.gridLevels.push({
        price: basePrice * (1 - this.gridSize * i),
        side: 'buy',
        amount: 1
      });
      
      // Sell levels above base price
      this.gridLevels.push({
        price: basePrice * (1 + this.gridSize * i),
        side: 'sell',
        amount: 1
      });
    }
  }
}

module.exports = StrategyManager;


