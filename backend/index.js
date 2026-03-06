const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static('../frontend'));

// 默认股票列表
let trackedStocks = [
  { code: '300274.SZ', name: '阳光电源' },
  { code: '002475.SZ', name: '立讯精密' }
];

// 股票数据缓存（模拟免费数据源，实际可以接入真实API）
async function getStockData(stockCode) {
  // 这里使用模拟数据，在生产环境可以接入真实API
  // 免费数据源示例：新浪财经、腾讯证券等
  const mockData = {
    '300274.SZ': {
      name: '阳光电源',
      code: '300274.SZ',
      price: (150 + Math.random() * 20).toFixed(2),
      change: (Math.random() * 10 - 5).toFixed(2),
      changePercent: (Math.random() * 5 - 2.5).toFixed(2),
      volume: (Math.random() * 10000000).toFixed(0),
      marketCap: '2100亿'
    },
    '002475.SZ': {
      name: '立讯精密',
      code: '002475.SZ',
      price: (30 + Math.random() * 5).toFixed(2),
      change: (Math.random() * 3 - 1.5).toFixed(2),
      changePercent: (Math.random() * 4 - 2).toFixed(2),
      volume: (Math.random() * 50000000).toFixed(0),
      marketCap: '2800亿'
    }
  };

  // 如果是已跟踪的股票，返回模拟数据；否则返回基础信息
  if (mockData[stockCode]) {
    return mockData[stockCode];
  }

  return {
    name: stockCode,
    code: stockCode,
    price: '0.00',
    change: '0.00',
    changePercent: '0.00',
    volume: '0',
    marketCap: '未知'
  };
}

// 使用 Tavily API 搜索股票相关新闻
async function searchStockNews(stockName, stockCode, maxResults = 5) {
  try {
    const query = `${stockName} ${stockCode} 股票 最新消息 行业新闻 公司动态`;
    const response = await axios.post(
      'https://api.tavily.com/search',
      {
        api_key: process.env.TAVILY_API_KEY,
        query: query,
        search_depth: 'basic',
        max_results: maxResults,
        include_answer: false,
        include_raw_content: false
      }
    );

    if (response.data && response.data.results) {
      return response.data.results.map(result => ({
        title: result.title,
        url: result.url,
        content: result.content || result.snippet,
        source: result.source || result.hostname,
        published_date: result.published_date
      }));
    }

    return [];
  } catch (error) {
    console.error(`Tavily API error for ${stockName}:`, error.message);
    return [];
  }
}

// 分析新闻对股票的影响（简单规则引擎）
function analyzeImpact(newsTitle, newsContent) {
  const positiveKeywords = ['增长', '上涨', '利好', '突破', '合作', '订单', '盈利', '增持', '收购'];
  const negativeKeywords = ['下跌', '利空', '减持', '违规', '调查', '裁员', '亏损', '风险'];

  const text = (newsTitle + ' ' + newsContent).toLowerCase();
  let score = 0;

  positiveKeywords.forEach(keyword => {
    if (text.includes(keyword)) score += 1;
  });

  negativeKeywords.forEach(keyword => {
    if (text.includes(keyword)) score -= 1;
  });

  if (score > 1) return { level: 'positive', description: '积极影响' };
  if (score < -1) return { level: 'negative', description: '消极影响' };
  return { level: 'neutral', description: '中性影响' };
}

// API 路由

// 获取所有跟踪的股票
app.get('/api/stocks', async (req, res) => {
  try {
    const stocksWithData = await Promise.all(
      trackedStocks.map(async (stock) => {
        const data = await getStockData(stock.code);
        return { ...stock, ...data };
      })
    );
    res.json({ success: true, data: stocksWithData });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 获取单个股票的详细信息和新闻
app.get('/api/stocks/:code', async (req, res) => {
  try {
    const stockCode = req.params.code;
    const stock = trackedStocks.find(s => s.code === stockCode);

    if (!stock) {
      return res.status(404).json({ success: false, error: '股票不在跟踪列表中' });
    }

    const [stockData, news] = await Promise.all([
      getStockData(stockCode),
      searchStockNews(stock.name, stockCode)
    ]);

    const newsWithAnalysis = news.map(item => ({
      ...item,
      impact: analyzeImpact(item.title, item.content)
    }));

    res.json({
      success: true,
      data: {
        ...stock,
        ...stockData,
        news: newsWithAnalysis
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 获取所有股票的最新动态（包含新闻）
app.get('/api/dashboard', async (req, res) => {
  try {
    const allData = await Promise.all(
      trackedStocks.map(async (stock) => {
        const [stockData, news] = await Promise.all([
          getStockData(stock.code),
          searchStockNews(stock.name, stock.code, 3)
        ]);

        const newsWithAnalysis = news.map(item => ({
          ...item,
          impact: analyzeImpact(item.title, item.content)
        }));

        return {
          ...stock,
          ...stockData,
          latestNews: newsWithAnalysis
        };
      })
    );

    res.json({ success: true, data: allData });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 添加股票（支持模糊搜索）
app.post('/api/stocks/search', async (req, res) => {
  try {
    const { keyword } = req.body;

    if (!keyword || keyword.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: '搜索关键词至少需要2个字符'
      });
    }

    // 模拟搜索功能 - 在生产环境可以接入股票数据API
    const allStocks = [
      { code: '300274.SZ', name: '阳光电源' },
      { code: '002475.SZ', name: '立讯精密' },
      { code: '000001.SZ', name: '平安银行' },
      { code: '600036.SS', name: '招商银行' },
      { code: '000858.SZ', name: '五粮液' },
      { code: '600519.SS', name: '贵州茅台' },
      { code: '002594.SZ', name: '比亚迪' },
      { code: '300750.SZ', name: '宁德时代' },
      { code: '601318.SS', name: '中国平安' },
      { code: '000651.SZ', name: '格力电器' }
    ];

    const results = allStocks.filter(stock =>
      stock.code.toLowerCase().includes(keyword.toLowerCase()) ||
      stock.name.includes(keyword)
    );

    res.json({ success: true, data: results });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 添加股票到跟踪列表
app.post('/api/stocks', (req, res) => {
  try {
    const { code, name } = req.body;

    if (!code || !name) {
      return res.status(400).json({
        success: false,
        error: '请提供股票代码和名称'
      });
    }

    const exists = trackedStocks.find(s => s.code === code);
    if (exists) {
      return res.status(400).json({
        success: false,
        error: '该股票已在跟踪列表中'
      });
    }

    trackedStocks.push({ code, name });
    res.json({ success: true, data: trackedStocks });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 从跟踪列表删除股票
app.delete('/api/stocks/:code', (req, res) => {
  try {
    const stockCode = req.params.code;
    const initialLength = trackedStocks.length;

    trackedStocks = trackedStocks.filter(s => s.code !== stockCode);

    if (trackedStocks.length === initialLength) {
      return res.status(404).json({
        success: false,
        error: '股票不在跟踪列表中'
      });
    }

    res.json({ success: true, data: trackedStocks });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`Stock Wealth Assistant API is running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  if (!process.env.TAVILY_API_KEY) {
    console.warn('Warning: TAVILY_API_KEY is not set');
  }
});