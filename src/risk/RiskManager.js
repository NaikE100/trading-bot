const EventEmitter = require('events');
const config = require('../../config/config');
const logger = require('../utils/logger');

class RiskManager extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.isActive = false;
    this.riskMetrics = {
      maxDrawdown: 0,
      currentDrawdown: 0,
      exposure: 0,
      correlation: 0,
      volatility: 0,
      riskScore: 0
    };
    this.positions = new Map();
    this.marketData = new Map();
  }

  async initialize() {
    try {
      logger.info('Initializing Risk Manager...');
      
      // Initialize risk parameters
      this.riskParameters = {
        maxRiskPerTrade: this.config.trading.riskPercentage / 100,
        maxPositions: this.config.trading.maxPositions,
        maxDrawdown: 0.1, // 10% max drawdown
        maxExposure: 0.8, // 80% max exposure
        correlationThreshold: 0.7,
        volatilityThreshold: 0.3
      };

      this.isActive = true;
      logger.info('Risk Manager initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Risk Manager:', error);
      throw error;
    }
  }

  async start() {
    try {
      logger.info('Starting Risk Manager...');
      this.isActive = true;
      logger.info('Risk Manager started successfully');
    } catch (error) {
      logger.error('Failed to start Risk Manager:', error);
      throw error;
    }
  }

  async stop() {
    try {
      logger.info('Stopping Risk Manager...');
      this.isActive = false;
      logger.info('Risk Manager stopped');
    } catch (error) {
      logger.error('Failed to stop Risk Manager:', error);
      throw error;
    }
  }

  async updateMarketData(data) {
    try {
      this.marketData.set(data.symbol, data);
      
      // Update risk metrics
      await this.calculateRiskMetrics();
    } catch (error) {
      logger.error('Error updating market data in risk manager:', error);
    }
  }

  async checkSignal(signal) {
    try {
      const riskCheck = {
        approved: true,
        reasons: [],
        warnings: []
      };

      // Check position limit
      if (this.positions.size >= this.riskParameters.maxPositions) {
        riskCheck.approved = false;
        riskCheck.reasons.push('Maximum positions reached');
      }

      // Check exposure limit
      const currentExposure = this.calculateExposure();
      if (currentExposure >= this.riskParameters.maxExposure) {
        riskCheck.approved = false;
        riskCheck.reasons.push('Maximum exposure reached');
      }

      // Check correlation with existing positions
      const correlation = this.calculateCorrelation(signal.symbol);
      if (correlation > this.riskParameters.correlationThreshold) {
        riskCheck.warnings.push('High correlation with existing positions');
      }

      // Check volatility
      const volatility = this.calculateVolatility(signal.symbol);
      if (volatility > this.riskParameters.volatilityThreshold) {
        riskCheck.warnings.push('High volatility detected');
      }

      // Check drawdown
      if (this.riskMetrics.currentDrawdown > this.riskParameters.maxDrawdown) {
        riskCheck.approved = false;
        riskCheck.reasons.push('Maximum drawdown exceeded');
      }

      return riskCheck;
    } catch (error) {
      logger.error('Error checking signal risk:', error);
      return {
        approved: false,
        reasons: ['Risk check failed'],
        warnings: []
      };
    }
  }

  calculatePositionSize(signal) {
    try {
      const { symbol, price } = signal;
      const accountBalance = 10000; // This should come from portfolio manager
      const riskAmount = accountBalance * this.riskParameters.maxRiskPerTrade;
      
      // Calculate position size based on risk
      const positionSize = riskAmount / price;
      
      // Apply additional risk adjustments
      const volatilityAdjustment = this.calculateVolatilityAdjustment(symbol);
      const correlationAdjustment = this.calculateCorrelationAdjustment(symbol);
      
      const adjustedSize = positionSize * volatilityAdjustment * correlationAdjustment;
      
      return Math.max(0.001, adjustedSize); // Minimum position size
    } catch (error) {
      logger.error('Error calculating position size:', error);
      return 0.001; // Return minimum size on error
    }
  }

  async calculateRiskMetrics() {
    try {
      // Calculate current drawdown
      this.riskMetrics.currentDrawdown = this.calculateCurrentDrawdown();
      
      // Calculate exposure
      this.riskMetrics.exposure = this.calculateExposure();
      
      // Calculate correlation
      this.riskMetrics.correlation = this.calculatePortfolioCorrelation();
      
      // Calculate volatility
      this.riskMetrics.volatility = this.calculatePortfolioVolatility();
      
      // Calculate overall risk score
      this.riskMetrics.riskScore = this.calculateRiskScore();
      
      // Emit risk alert if necessary
      if (this.riskMetrics.riskScore > 0.8) {
        this.emit('riskAlert', {
          type: 'highRisk',
          message: 'High risk detected',
          metrics: this.riskMetrics
        });
      }
    } catch (error) {
      logger.error('Error calculating risk metrics:', error);
    }
  }

  calculateExposure() {
    let totalExposure = 0;
    
    for (const [symbol, position] of this.positions) {
      const marketData = this.marketData.get(symbol);
      if (marketData) {
        totalExposure += position.size * marketData.price;
      }
    }
    
    return totalExposure / 10000; // Assuming 10k account balance
  }

  calculateCorrelation(symbol) {
    // Simplified correlation calculation
    // In a real implementation, this would use historical price data
    return Math.random() * 0.5; // Placeholder
  }

  calculateVolatility(symbol) {
    const marketData = this.marketData.get(symbol);
    if (!marketData) return 0;
    
    // Simplified volatility calculation
    // In a real implementation, this would use historical data
    return Math.random() * 0.2; // Placeholder
  }

  calculateCurrentDrawdown() {
    // Simplified drawdown calculation
    // In a real implementation, this would use portfolio value history
    return Math.random() * 0.05; // Placeholder
  }

  calculatePortfolioCorrelation() {
    // Calculate average correlation between all positions
    const symbols = Array.from(this.positions.keys());
    if (symbols.length < 2) return 0;
    
    let totalCorrelation = 0;
    let correlationCount = 0;
    
    for (let i = 0; i < symbols.length; i++) {
      for (let j = i + 1; j < symbols.length; j++) {
        const correlation = this.calculateCorrelation(symbols[i], symbols[j]);
        totalCorrelation += correlation;
        correlationCount++;
      }
    }
    
    return correlationCount > 0 ? totalCorrelation / correlationCount : 0;
  }

  calculatePortfolioVolatility() {
    // Calculate weighted average volatility of all positions
    let totalVolatility = 0;
    let totalWeight = 0;
    
    for (const [symbol, position] of this.positions) {
      const volatility = this.calculateVolatility(symbol);
      const weight = position.size;
      totalVolatility += volatility * weight;
      totalWeight += weight;
    }
    
    return totalWeight > 0 ? totalVolatility / totalWeight : 0;
  }

  calculateRiskScore() {
    const weights = {
      drawdown: 0.3,
      exposure: 0.25,
      correlation: 0.2,
      volatility: 0.25
    };
    
    const score = 
      this.riskMetrics.currentDrawdown * weights.drawdown +
      this.riskMetrics.exposure * weights.exposure +
      this.riskMetrics.correlation * weights.correlation +
      this.riskMetrics.volatility * weights.volatility;
    
    return Math.min(1, Math.max(0, score));
  }

  calculateVolatilityAdjustment(symbol) {
    const volatility = this.calculateVolatility(symbol);
    if (volatility > 0.2) return 0.5; // Reduce size for high volatility
    if (volatility < 0.05) return 1.2; // Increase size for low volatility
    return 1.0; // No adjustment
  }

  calculateCorrelationAdjustment(symbol) {
    const correlation = this.calculateCorrelation(symbol);
    if (correlation > 0.7) return 0.5; // Reduce size for high correlation
    return 1.0; // No adjustment
  }

  addPosition(position) {
    this.positions.set(position.symbol, position);
  }

  removePosition(symbol) {
    this.positions.delete(symbol);
  }

  updatePosition(symbol, updates) {
    const position = this.positions.get(symbol);
    if (position) {
      Object.assign(position, updates);
    }
  }

  getMetrics() {
    return this.riskMetrics;
  }

  getPositions() {
    return Array.from(this.positions.values());
  }

  async assessCurrentRisk() {
    try {
      await this.calculateRiskMetrics();
      
      // Check for risk alerts
      if (this.riskMetrics.riskScore > 0.8) {
        this.emit('riskAlert', {
          type: 'highRisk',
          message: 'Portfolio risk level is high',
          metrics: this.riskMetrics
        });
      }
      
      if (this.riskMetrics.currentDrawdown > this.riskParameters.maxDrawdown) {
        this.emit('riskAlert', {
          type: 'maxDrawdown',
          message: 'Maximum drawdown exceeded',
          metrics: this.riskMetrics
        });
      }
      
      if (this.riskMetrics.exposure > this.riskParameters.maxExposure) {
        this.emit('riskAlert', {
          type: 'maxExposure',
          message: 'Maximum exposure exceeded',
          metrics: this.riskMetrics
        });
      }
    } catch (error) {
      logger.error('Error assessing current risk:', error);
    }
  }
}

module.exports = RiskManager;


