const ccxt = require('ccxt');
const EventEmitter = require('events');
const config = require('../../config/config');
const logger = require('../utils/logger');

class ExchangeManager extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.exchanges = new Map();
    this.isConnected = false;
  }

  async initialize() {
    try {
      logger.info('Initializing Exchange Manager...');

      // Initialize supported exchanges
      await this.initializeExchanges();
      
      this.isConnected = true;
      logger.info('Exchange Manager initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Exchange Manager:', error);
      throw error;
    }
  }

  async initializeExchanges() {
    const exchangeConfigs = this.config.exchanges;

    // Initialize Binance
    if (exchangeConfigs.binance.apiKey && exchangeConfigs.binance.secret) {
      try {
        const binance = new ccxt.binance({
          apiKey: exchangeConfigs.binance.apiKey,
          secret: exchangeConfigs.binance.secret,
          sandbox: exchangeConfigs.binance.sandbox,
          enableRateLimit: exchangeConfigs.binance.enableRateLimit,
          rateLimit: exchangeConfigs.binance.rateLimit
        });

        this.exchanges.set('binance', binance);
        logger.info('Binance exchange initialized');
      } catch (error) {
        logger.error('Failed to initialize Binance:', error);
      }
    }

    // Initialize Coinbase
    if (exchangeConfigs.coinbase.apiKey && exchangeConfigs.coinbase.secret) {
      try {
        const coinbase = new ccxt.coinbasepro({
          apiKey: exchangeConfigs.coinbase.apiKey,
          secret: exchangeConfigs.coinbase.secret,
          passphrase: exchangeConfigs.coinbase.passphrase,
          sandbox: exchangeConfigs.coinbase.sandbox
        });

        this.exchanges.set('coinbase', coinbase);
        logger.info('Coinbase exchange initialized');
      } catch (error) {
        logger.error('Failed to initialize Coinbase:', error);
      }
    }

    // Initialize Kraken
    if (exchangeConfigs.kraken.apiKey && exchangeConfigs.kraken.secret) {
      try {
        const kraken = new ccxt.kraken({
          apiKey: exchangeConfigs.kraken.apiKey,
          secret: exchangeConfigs.kraken.secret,
          sandbox: exchangeConfigs.kraken.sandbox
        });

        this.exchanges.set('kraken', kraken);
        logger.info('Kraken exchange initialized');
      } catch (error) {
        logger.error('Failed to initialize Kraken:', error);
      }
    }
  }

  async start() {
    try {
      logger.info('Starting Exchange Manager...');

      // Test connections to all exchanges
      for (const [name, exchange] of this.exchanges) {
        try {
          await exchange.loadMarkets();
          logger.info(`Connected to ${name} exchange`);
        } catch (error) {
          logger.error(`Failed to connect to ${name}:`, error);
        }
      }

      // Start market data streams
      this.startMarketDataStreams();
      
      logger.info('Exchange Manager started successfully');
    } catch (error) {
      logger.error('Failed to start Exchange Manager:', error);
      throw error;
    }
  }

  async stop() {
    try {
      logger.info('Stopping Exchange Manager...');
      
      // Close all exchange connections
      for (const [name, exchange] of this.exchanges) {
        try {
          if (exchange.close) {
            await exchange.close();
          }
          logger.info(`Disconnected from ${name} exchange`);
        } catch (error) {
          logger.error(`Error disconnecting from ${name}:`, error);
        }
      }

      this.isConnected = false;
      logger.info('Exchange Manager stopped');
    } catch (error) {
      logger.error('Failed to stop Exchange Manager:', error);
      throw error;
    }
  }

  startMarketDataStreams() {
    // Start WebSocket connections for real-time data
    for (const [name, exchange] of this.exchanges) {
      if (exchange.has['ws']) {
        this.startWebSocketStream(name, exchange);
      } else {
        // Fallback to polling for exchanges without WebSocket support
        this.startPollingStream(name, exchange);
      }
    }
  }

  startWebSocketStream(exchangeName, exchange) {
    // WebSocket implementation would go here
    // For now, we'll use polling as fallback
    this.startPollingStream(exchangeName, exchange);
  }

  startPollingStream(exchangeName, exchange) {
    const interval = 60000; // 1 minute

    setInterval(async () => {
      try {
        const tickers = await exchange.fetchTickers();
        
        for (const [symbol, ticker] of Object.entries(tickers)) {
          this.emit('tick', {
            exchange: exchangeName,
            symbol,
            price: ticker.last,
            volume: ticker.baseVolume,
            timestamp: new Date()
          });
        }
      } catch (error) {
        logger.error(`Error fetching data from ${exchangeName}:`, error);
      }
    }, interval);
  }

  async getMarketData(symbol) {
    try {
      // Get data from primary exchange (Binance)
      const exchange = this.exchanges.get('binance');
      if (!exchange) {
        throw new Error('No exchange available');
      }

      const ticker = await exchange.fetchTicker(symbol);
      return {
        symbol,
        price: ticker.last,
        volume: ticker.baseVolume,
        timestamp: new Date()
      };
    } catch (error) {
      logger.error('Error getting market data:', error);
      throw error;
    }
  }

  async placeOrder(orderData) {
    try {
      const { exchange: exchangeName, symbol, side, amount, price, type } = orderData;
      const exchange = this.exchanges.get(exchangeName);
      
      if (!exchange) {
        throw new Error(`Exchange ${exchangeName} not available`);
      }

      const order = await exchange.createOrder(symbol, type, side, amount, price);
      
      this.emit('order', {
        id: order.id,
        symbol: order.symbol,
        side: order.side,
        amount: order.amount,
        price: order.price,
        status: order.status,
        timestamp: new Date()
      });

      return {
        success: true,
        orderId: order.id,
        order
      };
    } catch (error) {
      logger.error('Error placing order:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getBalance(exchangeName = 'binance') {
    try {
      const exchange = this.exchanges.get(exchangeName);
      if (!exchange) {
        throw new Error(`Exchange ${exchangeName} not available`);
      }

      const balance = await exchange.fetchBalance();
      return balance;
    } catch (error) {
      logger.error('Error getting balance:', error);
      throw error;
    }
  }

  async getPositions(exchangeName = 'binance') {
    try {
      const exchange = this.exchanges.get(exchangeName);
      if (!exchange) {
        throw new Error(`Exchange ${exchangeName} not available`);
      }

      if (exchange.has['fetchPositions']) {
        const positions = await exchange.fetchPositions();
        return positions;
      } else {
        // Fallback for exchanges without position support
        return [];
      }
    } catch (error) {
      logger.error('Error getting positions:', error);
      throw error;
    }
  }

  getAvailableExchanges() {
    return Array.from(this.exchanges.keys());
  }

  isExchangeAvailable(exchangeName) {
    return this.exchanges.has(exchangeName);
  }
}

module.exports = ExchangeManager;


