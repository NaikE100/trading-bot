const EventEmitter = require('events');
const config = require('../../config/config');
const logger = require('../utils/logger');
const Portfolio = require('../api/models/Portfolio');

class PortfolioManager extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.isActive = false;
    this.portfolio = null;
    this.positions = new Map();
    this.balances = {
      total: 0,
      available: 0,
      locked: 0
    };
  }

  async initialize() {
    try {
      logger.info('Initializing Portfolio Manager...');
      
      // Load or create portfolio
      await this.loadPortfolio();
      
      this.isActive = true;
      logger.info('Portfolio Manager initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Portfolio Manager:', error);
      throw error;
    }
  }

  async start() {
    try {
      logger.info('Starting Portfolio Manager...');
      this.isActive = true;
      logger.info('Portfolio Manager started successfully');
    } catch (error) {
      logger.error('Failed to start Portfolio Manager:', error);
      throw error;
    }
  }

  async stop() {
    try {
      logger.info('Stopping Portfolio Manager...');
      this.isActive = false;
      logger.info('Portfolio Manager stopped');
    } catch (error) {
      logger.error('Failed to stop Portfolio Manager:', error);
      throw error;
    }
  }

  async loadPortfolio() {
    try {
      // Try to load existing portfolio
      this.portfolio = await Portfolio.findOne({ portfolioId: 'main-portfolio' });
      
      if (!this.portfolio) {
        // Create new portfolio
        this.portfolio = new Portfolio({
          portfolioId: 'main-portfolio',
          name: 'Main Portfolio',
          balances: {
            total: 10000,
            available: 10000,
            locked: 0,
            currencies: [
              { currency: 'USDT', amount: 10000, available: 10000, locked: 0 }
            ]
          }
        });
        
        await this.portfolio.save();
        logger.info('Created new portfolio');
      } else {
        logger.info('Loaded existing portfolio');
      }
      
      // Update local balances
      this.balances = this.portfolio.balances;
    } catch (error) {
      logger.error('Error loading portfolio:', error);
      throw error;
    }
  }

  async updateMarketData(data) {
    try {
      // Update position values with current market data
      for (const [symbol, position] of this.positions) {
        if (data.symbol === symbol) {
          position.currentPrice = data.price;
          position.unrealizedPnl = this.calculateUnrealizedPnl(position);
          
          // Update portfolio position
          await this.updatePortfolioPosition(position);
        }
      }
    } catch (error) {
      logger.error('Error updating market data in portfolio manager:', error);
    }
  }

  async addPosition(positionData) {
    try {
      const position = {
        positionId: positionData.positionId || this.generatePositionId(),
        symbol: positionData.symbol,
        side: positionData.side,
        size: positionData.amount,
        entryPrice: positionData.price,
        currentPrice: positionData.price,
        status: 'open',
        openedAt: new Date(),
        strategy: positionData.strategy || 'default',
        unrealizedPnl: 0
      };
      
      // Add to local positions
      this.positions.set(position.symbol, position);
      
      // Update portfolio
      await this.portfolio.addPosition(position);
      
      // Update balances
      await this.updateBalances();
      
      this.emit('positionUpdate', position);
      logger.info(`Added position: ${position.symbol} ${position.side} ${position.size}`);
    } catch (error) {
      logger.error('Error adding position:', error);
      throw error;
    }
  }

  async updatePosition(positionData) {
    try {
      const { symbol, updates } = positionData;
      const position = this.positions.get(symbol);
      
      if (position) {
        Object.assign(position, updates);
        
        // Update portfolio
        await this.portfolio.updatePosition(position.positionId, updates);
        
        this.emit('positionUpdate', position);
        logger.info(`Updated position: ${symbol}`);
      }
    } catch (error) {
      logger.error('Error updating position:', error);
      throw error;
    }
  }

  async closePosition(symbol, exitPrice) {
    try {
      const position = this.positions.get(symbol);
      
      if (position) {
        // Calculate final PnL
        const realizedPnl = this.calculateRealizedPnl(position, exitPrice);
        
        // Update position
        position.status = 'closed';
        position.closedAt = new Date();
        position.currentPrice = exitPrice;
        position.realizedPnl = realizedPnl;
        
        // Update portfolio
        await this.portfolio.removePosition(position.positionId);
        
        // Update balances
        await this.updateBalances();
        
        // Remove from local positions
        this.positions.delete(symbol);
        
        this.emit('positionUpdate', position);
        logger.info(`Closed position: ${symbol}, PnL: ${realizedPnl}`);
      }
    } catch (error) {
      logger.error('Error closing position:', error);
      throw error;
    }
  }

  async updateBalances() {
    try {
      // Calculate total portfolio value
      let totalValue = this.balances.available;
      let lockedValue = 0;
      
      for (const [symbol, position] of this.positions) {
        const positionValue = position.size * position.currentPrice;
        totalValue += positionValue;
        lockedValue += positionValue;
      }
      
      // Update portfolio balances
      this.portfolio.balances.total = totalValue;
      this.portfolio.balances.locked = lockedValue;
      
      await this.portfolio.save();
      
      this.emit('balanceUpdate', this.portfolio.balances);
    } catch (error) {
      logger.error('Error updating balances:', error);
      throw error;
    }
  }

  calculateUnrealizedPnl(position) {
    const priceDiff = position.currentPrice - position.entryPrice;
    return position.side === 'long' 
      ? priceDiff * position.size 
      : -priceDiff * position.size;
  }

  calculateRealizedPnl(position, exitPrice) {
    const priceDiff = exitPrice - position.entryPrice;
    return position.side === 'long' 
      ? priceDiff * position.size 
      : -priceDiff * position.size;
  }

  async updatePortfolioPosition(position) {
    try {
      await this.portfolio.updatePosition(position.positionId, {
        currentPrice: position.currentPrice,
        unrealizedPnl: position.unrealizedPnl
      });
    } catch (error) {
      logger.error('Error updating portfolio position:', error);
    }
  }

  generatePositionId() {
    return `pos-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  getActiveSymbols() {
    return Array.from(this.positions.keys());
  }

  getPositions() {
    return Array.from(this.positions.values());
  }

  getBalances() {
    return this.balances;
  }

  getPerformance() {
    if (!this.portfolio) return null;
    
    return {
      totalPnl: this.portfolio.performance.totalPnl,
      dailyPnl: this.portfolio.performance.dailyPnl,
      totalReturn: this.portfolio.performance.totalReturn,
      winRate: this.portfolio.statistics.winRate,
      totalTrades: this.portfolio.statistics.totalTrades,
      maxDrawdown: this.portfolio.riskMetrics.maxDrawdown,
      sharpeRatio: this.portfolio.riskMetrics.sharpeRatio
    };
  }

  async rebalance() {
    try {
      if (!this.isActive) return;
      
      logger.info('Starting portfolio rebalancing...');
      
      // Calculate target allocations
      const targetAllocations = this.calculateTargetAllocations();
      
      // Rebalance positions
      await this.rebalancePositions(targetAllocations);
      
      logger.info('Portfolio rebalancing completed');
    } catch (error) {
      logger.error('Error rebalancing portfolio:', error);
    }
  }

  calculateTargetAllocations() {
    // Simple equal-weight allocation for now
    const symbols = this.getActiveSymbols();
    const allocation = 1.0 / Math.max(symbols.length, 1);
    
    const allocations = {};
    symbols.forEach(symbol => {
      allocations[symbol] = allocation;
    });
    
    return allocations;
  }

  async rebalancePositions(targetAllocations) {
    try {
      const totalValue = this.balances.total;
      
      for (const [symbol, targetAllocation] of Object.entries(targetAllocations)) {
        const targetValue = totalValue * targetAllocation;
        const currentPosition = this.positions.get(symbol);
        
        if (currentPosition) {
          const currentValue = currentPosition.size * currentPosition.currentPrice;
          const difference = targetValue - currentValue;
          
          if (Math.abs(difference) > totalValue * 0.01) { // 1% threshold
            // Rebalance position
            const adjustment = difference / currentPosition.currentPrice;
            
            if (adjustment > 0) {
              // Buy more
              this.emit('rebalanceSignal', {
                symbol,
                side: 'buy',
                amount: adjustment,
                reason: 'rebalance'
              });
            } else {
              // Sell some
              this.emit('rebalanceSignal', {
                symbol,
                side: 'sell',
                amount: Math.abs(adjustment),
                reason: 'rebalance'
              });
            }
          }
        }
      }
    } catch (error) {
      logger.error('Error rebalancing positions:', error);
    }
  }
}

module.exports = PortfolioManager;


