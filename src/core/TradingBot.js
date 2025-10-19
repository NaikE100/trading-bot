const EventEmitter = require('events');
const config = require('../../config/config');
const logger = require('../utils/logger');
const ExchangeManager = require('../exchanges/ExchangeManager');
const StrategyManager = require('../strategies/StrategyManager');
const RiskManager = require('../risk/RiskManager');
const PortfolioManager = require('../portfolio/PortfolioManager');
const AIManager = require('../ai/AIManager');

class TradingBot extends EventEmitter {
  constructor(config, io) {
    super();
    this.config = config;
    this.io = io;
    this.isRunning = false;
    this.exchangeManager = null;
    this.strategyManager = null;
    this.riskManager = null;
    this.portfolioManager = null;
    this.aiManager = null;
    this.marketData = new Map();
    this.positions = new Map();
    this.orders = new Map();
  }

  async initialize() {
    try {
      logger.info('Initializing Trading Bot...');

      // Initialize managers
      this.exchangeManager = new ExchangeManager(this.config);
      this.strategyManager = new StrategyManager(this.config);
      this.riskManager = new RiskManager(this.config);
      this.portfolioManager = new PortfolioManager(this.config);
      this.aiManager = new AIManager(this.config);

      // Initialize all managers
      await this.exchangeManager.initialize();
      await this.strategyManager.initialize();
      await this.riskManager.initialize();
      await this.portfolioManager.initialize();
      await this.aiManager.initialize();

      // Setup event listeners
      this.setupEventListeners();

      logger.info('Trading Bot initialized successfully');
      this.emit('initialized');
    } catch (error) {
      logger.error('Failed to initialize Trading Bot:', error);
      throw error;
    }
  }

  setupEventListeners() {
    // Exchange events
    this.exchangeManager.on('tick', (data) => {
      this.handleMarketTick(data);
    });

    this.exchangeManager.on('order', (order) => {
      this.handleOrderUpdate(order);
    });

    this.exchangeManager.on('error', (error) => {
      logger.error('Exchange error:', error);
      this.emit('error', error);
    });

    // Strategy events
    this.strategyManager.on('signal', (signal) => {
      this.handleTradingSignal(signal);
    });

    this.strategyManager.on('error', (error) => {
      logger.error('Strategy error:', error);
    });

    // Risk events
    this.riskManager.on('riskAlert', (alert) => {
      this.handleRiskAlert(alert);
    });

    // Portfolio events
    this.portfolioManager.on('balanceUpdate', (balance) => {
      this.handleBalanceUpdate(balance);
    });

    this.portfolioManager.on('positionUpdate', (position) => {
      this.handlePositionUpdate(position);
    });
  }

  async start() {
    if (this.isRunning) {
      logger.warn('Trading bot is already running');
      return;
    }

    try {
      logger.info('Starting Trading Bot...');

      // Start all managers
      await this.exchangeManager.start();
      await this.strategyManager.start();
      await this.riskManager.start();
      await this.portfolioManager.start();

      this.isRunning = true;
      this.emit('started');

      logger.info('Trading Bot started successfully');
      this.broadcastStatus('started');
    } catch (error) {
      logger.error('Failed to start Trading Bot:', error);
      throw error;
    }
  }

  async stop() {
    if (!this.isRunning) {
      logger.warn('Trading bot is not running');
      return;
    }

    try {
      logger.info('Stopping Trading Bot...');

      // Close all open positions if configured
      if (this.config.trading.closePositionsOnStop) {
        await this.closeAllPositions();
      }

      // Stop all managers
      await this.strategyManager.stop();
      await this.exchangeManager.stop();
      await this.riskManager.stop();
      await this.portfolioManager.stop();

      this.isRunning = false;
      this.emit('stopped');

      logger.info('Trading Bot stopped successfully');
      this.broadcastStatus('stopped');
    } catch (error) {
      logger.error('Failed to stop Trading Bot:', error);
      throw error;
    }
  }

  async handleMarketTick(data) {
    try {
      // Update market data
      this.marketData.set(data.symbol, data);

      // Update strategies with new data
      await this.strategyManager.updateMarketData(data);

      // Update risk manager
      await this.riskManager.updateMarketData(data);

      // Update portfolio
      await this.portfolioManager.updateMarketData(data);

      // Broadcast to clients
      this.io.emit('marketData', data);

      // AI analysis if enabled
      if (this.config.ai.useAiAnalysis) {
        await this.aiManager.analyzeMarketData(data);
      }
    } catch (error) {
      logger.error('Error handling market tick:', error);
    }
  }

  async handleTradingSignal(signal) {
    try {
      logger.strategy('Received trading signal', signal);

      // Risk check before executing
      const riskCheck = await this.riskManager.checkSignal(signal);
      if (!riskCheck.approved) {
        logger.risk('Signal rejected by risk manager', riskCheck);
        return;
      }

      // Execute trade
      const result = await this.executeTrade(signal);
      
      if (result.success) {
        logger.trade('Trade executed successfully', result);
        this.emit('tradeExecuted', result);
        this.broadcastTrade(result);
      } else {
        logger.error('Trade execution failed:', result.error);
      }
    } catch (error) {
      logger.error('Error handling trading signal:', error);
    }
  }

  async executeTrade(signal) {
    try {
      const { symbol, side, amount, price, type } = signal;
      
      // Calculate position size
      const positionSize = await this.riskManager.calculatePositionSize(signal);
      
      // Place order
      const order = await this.exchangeManager.placeOrder({
        symbol,
        side,
        amount: positionSize,
        price,
        type,
        timeInForce: 'GTC'
      });

      if (order.success) {
        // Update portfolio
        await this.portfolioManager.addPosition({
          symbol,
          side,
          amount: positionSize,
          entryPrice: price,
          orderId: order.orderId
        });

        return {
          success: true,
          orderId: order.orderId,
          symbol,
          side,
          amount: positionSize,
          price,
          timestamp: new Date()
        };
      } else {
        return {
          success: false,
          error: order.error
        };
      }
    } catch (error) {
      logger.error('Error executing trade:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async handleOrderUpdate(order) {
    try {
      this.orders.set(order.id, order);

      // Update portfolio if order is filled
      if (order.status === 'filled') {
        await this.portfolioManager.updatePosition(order);
      }

      // Broadcast to clients
      this.io.emit('orderUpdate', order);
    } catch (error) {
      logger.error('Error handling order update:', error);
    }
  }

  async handleRiskAlert(alert) {
    try {
      logger.risk('Risk alert triggered', alert);

      // Take appropriate action based on alert type
      switch (alert.type) {
        case 'maxDrawdown':
          await this.handleMaxDrawdownAlert(alert);
          break;
        case 'positionSize':
          await this.handlePositionSizeAlert(alert);
          break;
        case 'correlation':
          await this.handleCorrelationAlert(alert);
          break;
        default:
          logger.warn('Unknown risk alert type:', alert.type);
      }

      this.emit('riskAlert', alert);
      this.broadcastRiskAlert(alert);
    } catch (error) {
      logger.error('Error handling risk alert:', error);
    }
  }

  async handleBalanceUpdate(balance) {
    try {
      this.io.emit('balanceUpdate', balance);
    } catch (error) {
      logger.error('Error handling balance update:', error);
    }
  }

  async handlePositionUpdate(position) {
    try {
      this.positions.set(position.symbol, position);
      this.io.emit('positionUpdate', position);
    } catch (error) {
      logger.error('Error handling position update:', error);
    }
  }

  async updateMarketData() {
    try {
      if (!this.isRunning) return;

      const symbols = this.portfolioManager.getActiveSymbols();
      for (const symbol of symbols) {
        const data = await this.exchangeManager.getMarketData(symbol);
        if (data) {
          await this.handleMarketTick(data);
        }
      }
    } catch (error) {
      logger.error('Error updating market data:', error);
    }
  }

  async rebalancePortfolio() {
    try {
      if (!this.isRunning) return;

      logger.info('Starting portfolio rebalancing...');
      await this.portfolioManager.rebalance();
      logger.info('Portfolio rebalancing completed');
    } catch (error) {
      logger.error('Error rebalancing portfolio:', error);
    }
  }

  async assessRisk() {
    try {
      if (!this.isRunning) return;

      await this.riskManager.assessCurrentRisk();
    } catch (error) {
      logger.error('Error assessing risk:', error);
    }
  }

  async closeAllPositions() {
    try {
      logger.info('Closing all positions...');
      const positions = Array.from(this.positions.values());
      
      for (const position of positions) {
        await this.exchangeManager.closePosition(position);
      }
      
      logger.info('All positions closed');
    } catch (error) {
      logger.error('Error closing positions:', error);
    }
  }

  broadcastStatus(status) {
    this.io.emit('botStatus', {
      status,
      timestamp: new Date(),
      isRunning: this.isRunning
    });
  }

  broadcastTrade(trade) {
    this.io.emit('trade', trade);
  }

  broadcastRiskAlert(alert) {
    this.io.emit('riskAlert', alert);
  }

  // Getters for API
  getStatus() {
    return {
      isRunning: this.isRunning,
      positions: Array.from(this.positions.values()),
      orders: Array.from(this.orders.values()),
      marketData: Object.fromEntries(this.marketData),
      timestamp: new Date()
    };
  }

  getPerformance() {
    return this.portfolioManager.getPerformance();
  }

  getRiskMetrics() {
    return this.riskManager.getMetrics();
  }
}

module.exports = TradingBot;


