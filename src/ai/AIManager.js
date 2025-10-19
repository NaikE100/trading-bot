const EventEmitter = require('events');
const config = require('../../config/config');
const logger = require('../utils/logger');

class AIManager extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.isActive = false;
    this.openai = null;
    this.analysisCache = new Map();
  }

  async initialize() {
    try {
      logger.info('Initializing AI Manager...');
      
      // Initialize OpenAI if API key is provided
      if (this.config.ai.openaiApiKey) {
        const { OpenAI } = require('openai');
        this.openai = new OpenAI({
          apiKey: this.config.ai.openaiApiKey
        });
        logger.info('OpenAI initialized');
      } else {
        logger.warn('OpenAI API key not provided, AI features disabled');
      }
      
      this.isActive = true;
      logger.info('AI Manager initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize AI Manager:', error);
      throw error;
    }
  }

  async start() {
    try {
      logger.info('Starting AI Manager...');
      this.isActive = true;
      logger.info('AI Manager started successfully');
    } catch (error) {
      logger.error('Failed to start AI Manager:', error);
      throw error;
    }
  }

  async stop() {
    try {
      logger.info('Stopping AI Manager...');
      this.isActive = false;
      logger.info('AI Manager stopped');
    } catch (error) {
      logger.error('Failed to stop AI Manager:', error);
      throw error;
    }
  }

  async analyzeMarketData(marketData) {
    try {
      if (!this.isActive || !this.openai) return null;
      
      const { symbol, price, volume, timestamp } = marketData;
      
      // Check cache first
      const cacheKey = `${symbol}-${Math.floor(timestamp.getTime() / 60000)}`; // 1-minute cache
      if (this.analysisCache.has(cacheKey)) {
        return this.analysisCache.get(cacheKey);
      }
      
      // Prepare market context
      const context = this.prepareMarketContext(marketData);
      
      // Generate AI analysis
      const analysis = await this.generateAnalysis(context);
      
      // Cache the result
      this.analysisCache.set(cacheKey, analysis);
      
      // Clean old cache entries
      this.cleanCache();
      
      return analysis;
    } catch (error) {
      logger.error('Error analyzing market data:', error);
      return null;
    }
  }

  prepareMarketContext(marketData) {
    const { symbol, price, volume, timestamp } = marketData;
    
    return {
      symbol,
      price,
      volume,
      timestamp: timestamp.toISOString(),
      marketCap: volume * price, // Simplified calculation
      volatility: this.calculateVolatility(symbol),
      trend: this.determineTrend(symbol),
      support: this.findSupport(symbol),
      resistance: this.findResistance(symbol)
    };
  }

  async generateAnalysis(context) {
    try {
      const prompt = this.buildAnalysisPrompt(context);
      
      const response = await this.openai.chat.completions.create({
        model: this.config.ai.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert cryptocurrency trading analyst. Provide concise, data-driven analysis of market conditions and trading opportunities.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: this.config.ai.maxTokens,
        temperature: this.config.ai.temperature
      });
      
      const analysis = this.parseAnalysisResponse(response.choices[0].message.content);
      
      logger.ai('AI analysis generated', { symbol: context.symbol, analysis });
      
      return analysis;
    } catch (error) {
      logger.error('Error generating AI analysis:', error);
      return null;
    }
  }

  buildAnalysisPrompt(context) {
    return `
Analyze the following cryptocurrency market data and provide trading insights:

Symbol: ${context.symbol}
Price: $${context.price}
Volume: ${context.volume}
Market Cap: $${context.marketCap}
Volatility: ${context.volatility}
Trend: ${context.trend}
Support: $${context.support}
Resistance: $${context.resistance}
Timestamp: ${context.timestamp}

Please provide:
1. Market sentiment (bullish/bearish/neutral)
2. Confidence level (0-1)
3. Key trading signals
4. Risk assessment
5. Price targets
6. Trading recommendation

Format your response as JSON with the following structure:
{
  "sentiment": "bullish|bearish|neutral",
  "confidence": 0.0-1.0,
  "signals": ["signal1", "signal2"],
  "risk": "low|medium|high",
  "priceTargets": {
    "support": price,
    "resistance": price
  },
  "recommendation": "buy|sell|hold",
  "reasoning": "detailed explanation"
}
    `;
  }

  parseAnalysisResponse(response) {
    try {
      // Extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }
      
      const analysis = JSON.parse(jsonMatch[0]);
      
      // Validate required fields
      if (!analysis.sentiment || !analysis.confidence || !analysis.recommendation) {
        throw new Error('Invalid analysis format');
      }
      
      return analysis;
    } catch (error) {
      logger.error('Error parsing AI analysis response:', error);
      
      // Return fallback analysis
      return {
        sentiment: 'neutral',
        confidence: 0.5,
        signals: [],
        risk: 'medium',
        priceTargets: {
          support: 0,
          resistance: 0
        },
        recommendation: 'hold',
        reasoning: 'Analysis failed, defaulting to hold'
      };
    }
  }

  calculateVolatility(symbol) {
    // Simplified volatility calculation
    // In a real implementation, this would use historical price data
    return Math.random() * 0.2; // Placeholder
  }

  determineTrend(symbol) {
    // Simplified trend determination
    // In a real implementation, this would use technical indicators
    const trends = ['bullish', 'bearish', 'sideways'];
    return trends[Math.floor(Math.random() * trends.length)];
  }

  findSupport(symbol) {
    // Simplified support calculation
    // In a real implementation, this would use technical analysis
    return Math.random() * 1000; // Placeholder
  }

  findResistance(symbol) {
    // Simplified resistance calculation
    // In a real implementation, this would use technical analysis
    return Math.random() * 1000 + 1000; // Placeholder
  }

  cleanCache() {
    const now = Date.now();
    const maxAge = 5 * 60 * 1000; // 5 minutes
    
    for (const [key, value] of this.analysisCache) {
      if (now - value.timestamp > maxAge) {
        this.analysisCache.delete(key);
      }
    }
  }

  async generateTradingSignal(marketData, aiAnalysis) {
    try {
      if (!aiAnalysis) return null;
      
      const { symbol, price } = marketData;
      const { sentiment, confidence, recommendation } = aiAnalysis;
      
      // Only generate signals for high-confidence recommendations
      if (confidence < 0.7) return null;
      
      let side = null;
      if (recommendation === 'buy' && sentiment === 'bullish') {
        side = 'buy';
      } else if (recommendation === 'sell' && sentiment === 'bearish') {
        side = 'sell';
      }
      
      if (!side) return null;
      
      const signal = {
        symbol,
        side,
        amount: this.calculatePositionSize(confidence),
        price,
        type: 'market',
        confidence,
        source: 'ai',
        reasoning: aiAnalysis.reasoning
      };
      
      logger.ai('AI trading signal generated', signal);
      
      return signal;
    } catch (error) {
      logger.error('Error generating AI trading signal:', error);
      return null;
    }
  }

  calculatePositionSize(confidence) {
    // Position size based on AI confidence
    const baseSize = 1.0;
    const confidenceMultiplier = Math.min(confidence * 2, 1.5); // Max 1.5x for high confidence
    
    return baseSize * confidenceMultiplier;
  }

  async analyzePortfolioRisk(portfolio) {
    try {
      if (!this.openai) return null;
      
      const prompt = `
Analyze the following portfolio for risk assessment:

Total Value: $${portfolio.balances.total}
Available Balance: $${portfolio.balances.available}
Locked Balance: $${portfolio.balances.locked}
Positions: ${portfolio.positions.length}
Total PnL: $${portfolio.performance.totalPnl}
Daily PnL: $${portfolio.performance.dailyPnl}
Max Drawdown: ${portfolio.riskMetrics.maxDrawdown}%
Sharpe Ratio: ${portfolio.riskMetrics.sharpeRatio}

Provide risk assessment and recommendations.
      `;
      
      const response = await this.openai.chat.completions.create({
        model: this.config.ai.model,
        messages: [
          {
            role: 'system',
            content: 'You are a risk management expert. Analyze portfolio risk and provide actionable recommendations.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 500,
        temperature: 0.3
      });
      
      return response.choices[0].message.content;
    } catch (error) {
      logger.error('Error analyzing portfolio risk:', error);
      return null;
    }
  }

  async generateMarketSummary(marketData) {
    try {
      if (!this.openai) return null;
      
      const symbols = Array.from(new Set(marketData.map(d => d.symbol)));
      const summary = {};
      
      for (const symbol of symbols) {
        const data = marketData.filter(d => d.symbol === symbol);
        const analysis = await this.analyzeMarketData(data[0]);
        
        if (analysis) {
          summary[symbol] = {
            sentiment: analysis.sentiment,
            confidence: analysis.confidence,
            recommendation: analysis.recommendation
          };
        }
      }
      
      return summary;
    } catch (error) {
      logger.error('Error generating market summary:', error);
      return null;
    }
  }
}

module.exports = AIManager;


