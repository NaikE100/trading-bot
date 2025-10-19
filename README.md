# Unfiltered Ventures Trading Bot

A sophisticated, AI-powered trading bot designed for algorithmic trading across multiple cryptocurrency and forex exchanges.

## 🚀 Features

- **Multi-Exchange Support**: Binance, Coinbase, Kraken, and more
- **AI-Powered Analysis**: OpenAI integration for market sentiment analysis
- **Risk Management**: Advanced position sizing and stop-loss mechanisms
- **Real-time Monitoring**: WebSocket connections for live market data
- **Portfolio Management**: Comprehensive tracking and analytics
- **Web Dashboard**: Real-time monitoring and control interface
- **Backtesting**: Historical strategy testing capabilities
- **Security**: Encrypted API keys and secure authentication

## 📋 Prerequisites

- Node.js 18+ 
- MongoDB
- Redis
- Exchange API keys

## 🛠️ Installation

1. **Clone and Setup**
   ```bash
   cd "Trading bot"
   npm install
   ```

2. **Environment Configuration**
   ```bash
   cp env.example .env
   # Edit .env with your API keys and configuration
   ```

3. **Database Setup**
   ```bash
   npm run setup
   ```

4. **Start the Bot**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

## 🏗️ Project Structure

```
Trading bot/
├── src/
│   ├── core/           # Core trading logic
│   ├── strategies/     # Trading strategies
│   ├── exchanges/      # Exchange integrations
│   ├── ai/            # AI/ML modules
│   ├── risk/          # Risk management
│   ├── portfolio/     # Portfolio management
│   ├── api/           # REST API endpoints
│   └── utils/         # Utility functions
├── frontend/          # Web dashboard
├── config/           # Configuration files
├── scripts/          # Setup and utility scripts
├── tests/            # Test files
└── docs/            # Documentation
```

## 🔧 Configuration

### Exchange Setup
1. Create accounts on supported exchanges
2. Generate API keys with trading permissions
3. Add keys to `.env` file
4. Enable sandbox mode for testing

### Trading Parameters
- `RISK_PERCENTAGE`: Maximum risk per trade (default: 2%)
- `MAX_POSITIONS`: Maximum concurrent positions
- `MIN_BALANCE`: Minimum account balance threshold

## 📊 Strategies

### Available Strategies
- **Mean Reversion**: Identifies overbought/oversold conditions
- **Momentum**: Follows trend direction
- **Arbitrage**: Exploits price differences across exchanges
- **Grid Trading**: Systematic buy/sell orders
- **AI Strategy**: Machine learning-based decisions

## 🎯 Usage

### Starting the Bot
```bash
npm start
```

### Web Dashboard
Access the dashboard at `http://localhost:3000`

### API Endpoints
- `GET /api/status` - Bot status
- `POST /api/strategy/start` - Start strategy
- `POST /api/strategy/stop` - Stop strategy
- `GET /api/portfolio` - Portfolio overview
- `GET /api/trades` - Trade history

## 🔒 Security

- API keys are encrypted at rest
- JWT-based authentication
- Rate limiting on all endpoints
- Input validation and sanitization

## 📈 Monitoring

- Real-time performance metrics
- Telegram notifications
- Email alerts for critical events
- Comprehensive logging

## 🧪 Testing

```bash
# Run all tests
npm test

# Run backtesting
npm run backtest

# Run specific strategy test
npm run test -- --grep "Mean Reversion"
```

## 📚 Documentation

- [Setup Guide](docs/setup.md)
- [Strategy Development](docs/strategies.md)
- [API Reference](docs/api.md)
- [Troubleshooting](docs/troubleshooting.md)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Contact: support@unfilteredventures.com

---

**⚠️ Disclaimer**: Trading involves risk. This bot is for educational purposes. Always test thoroughly before live trading.


