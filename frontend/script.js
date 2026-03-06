const API_BASE = ''; // 相对路径，因为后端提供静态文件

let currentStocks = [];

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  loadStocks();
  setupEventListeners();
});

// 设置事件监听器
function setupEventListeners() {
  document.getElementById('refreshBtn').addEventListener('click', loadStocks);

  document.getElementById('searchBtn').addEventListener('click', searchStocks);
  document.getElementById('searchInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') searchStocks();
  });

  document.getElementById('confirmAddBtn').addEventListener('click', addStock);
  document.getElementById('cancelAddBtn').addEventListener('click', cancelAdd);

  // 搜索框实时搜索
  let debounceTimer;
  document.getElementById('searchInput').addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (document.getElementById('searchInput').value.trim().length >= 2) {
        searchStocks();
      }
    }, 300);
  });
}

// 加载所有股票数据
async function loadStocks() {
  try {
    const response = await fetch(`${API_BASE}/api/dashboard`);
    const result = await response.json();

    if (result.success) {
      currentStocks = result.data;
      renderStocks(currentStocks);
      updateLastUpdateTime();
    } else {
      showError('加载失败: ' + result.error);
    }
  } catch (error) {
    showError('网络错误: ' + error.message);
  }
}

// 渲染股票列表
function renderStocks(stocks) {
  const grid = document.getElementById('stocksGrid');

  if (!stocks || stocks.length === 0) {
    grid.innerHTML = '<div class="empty-state">暂无跟踪的股票，请添加股票</div>';
    return;
  }

  grid.innerHTML = stocks.map(stock => createStockCard(stock)).join('');

  // 绑定删除按钮事件
  stocks.forEach(stock => {
    const deleteBtn = document.getElementById(`delete-${stock.code}`);
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => deleteStock(stock.code));
    }
  });
}

// 创建股票卡片
function createStockCard(stock) {
  const changeClass = parseFloat(stock.change) >= 0 ? 'positive' : 'negative';
  const changeSign = parseFloat(stock.change) >= 0 ? '+' : '';

  const newsHtml = stock.latestNews && stock.latestNews.length > 0
    ? stock.latestNews.map(news => createNewsItem(news)).join('')
    : '<p style="color: #a0aec0; font-size: 0.9em; text-align: center; padding: 20px;">暂无最新新闻</p>';

  return `
    <div class="stock-card" id="stock-${stock.code}">
      <div class="stock-header">
        <div class="stock-title">
          <h3>${stock.name}</h3>
          <span class="code">${stock.code}</span>
        </div>
        <button class="delete-btn" id="delete-${stock.code}" title="删除股票">🗑️</button>
      </div>

      <div class="stock-price">
        <span class="price">¥${stock.price}</span>
        <span class="change ${changeClass}">
          ${changeSign}${stock.change} (${changeSign}${stock.changePercent}%)
        </span>
      </div>

      <div class="market-info">
        <div class="info-item">
          <span class="info-label">成交量</span>
          <span class="info-value">${Number(stock.volume).toLocaleString()}</span>
        </div>
        <div class="info-item">
          <span class="info-label">市值</span>
          <span class="info-value">${stock.marketCap}</span>
        </div>
      </div>

      <div class="news-section">
        <h4>📰 最新动态</h4>
        ${newsHtml}
      </div>
    </div>
  `;
}

// 创建新闻项
function createNewsItem(news) {
  const impactClass = news.impact.level;
  const impactText = news.impact.description;

  const date = news.published_date
    ? new Date(news.published_date).toLocaleDateString('zh-CN')
    : '未知日期';

  return `
    <div class="news-item ${impactClass}">
      <div class="news-title">
        <a href="${news.url}" target="_blank" rel="noopener noreferrer">
          ${news.title}
        </a>
      </div>
      <div class="news-content">${news.content}</div>
      <div class="news-meta">
        <span>${news.source} · ${date}</span>
        <span class="impact-badge ${impactClass}">${impactText}</span>
      </div>
    </div>
  `;
}

// 搜索股票
async function searchStocks() {
  const keyword = document.getElementById('searchInput').value.trim();
  if (!keyword || keyword.length < 2) {
    showMessage('请输入至少2个字符进行搜索', 'warning');
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/api/stocks/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyword })
    });

    const result = await response.json();

    if (result.success) {
      renderSearchResults(result.data, keyword);
    } else {
      showError('搜索失败: ' + result.error);
    }
  } catch (error) {
    showError('搜索出错: ' + error.message);
  }
}

// 渲染搜索结果
function renderSearchResults(stocks, keyword) {
  const resultsDiv = document.getElementById('searchResults');

  if (!stocks || stocks.length === 0) {
    resultsDiv.innerHTML = `<p style="color: #a0aec0;">未找到匹配"${keyword}"的股票</p>`;
    return;
  }

  resultsDiv.innerHTML = `
    <h3 style="margin-bottom: 10px; color: #2d3748;">搜索结果</h3>
    ${stocks.map(stock => `
      <div class="search-result-item">
        <div class="stock-info">
          <span class="stock-code">${stock.code}</span>
          <span class="stock-name">${stock.name}</span>
        </div>
        <button class="btn btn-secondary select-stock-btn"
                data-code="${stock.code}"
                data-name="${stock.name}">
          选择
        </button>
      </div>
    `).join('')}
  `;

  // 绑定选择按钮事件
  document.querySelectorAll('.select-stock-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const code = btn.dataset.code;
      const name = btn.dataset.name;
      showAddStockForm(code, name);
    });
  });
}

// 显示添加股票表单
function showAddStockForm(code, name) {
  const inputDiv = document.getElementById('addStockInput');
  const codeInput = document.getElementById('newStockCode');
  const nameInput = document.getElementById('newStockName');

  codeInput.value = code;
  nameInput.value = name;
  inputDiv.classList.remove('hidden');

  // 滚动到表单
  inputDiv.scrollIntoView({ behavior: 'smooth' });
}

// 取消添加
function cancelAdd() {
  const inputDiv = document.getElementById('addStockInput');
  inputDiv.classList.add('hidden');
  document.getElementById('searchResults').innerHTML = '';
}

// 添加股票
async function addStock() {
  const code = document.getElementById('newStockCode').value.trim();
  const name = document.getElementById('newStockName').value.trim();

  if (!code || !name) {
    showMessage('请填写股票代码和名称', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/api/stocks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, name })
    });

    const result = await response.json();

    if (result.success) {
      showMessage(`已添加股票: ${name} (${code})`, 'success');
      cancelAdd();
      loadStocks();
    } else {
      showError('添加失败: ' + result.error);
    }
  } catch (error) {
    showError('添加出错: ' + error.message);
  }
}

// 删除股票
async function deleteStock(code) {
  if (!confirm(`确定要删除股票 ${code} 吗？`)) {
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/api/stocks/${code}`, {
      method: 'DELETE'
    });

    const result = await response.json();

    if (result.success) {
      showMessage(`已删除股票: ${code}`, 'success');
      loadStocks();
    } else {
      showError('删除失败: ' + result.error);
    }
  } catch (error) {
    showError('删除出错: ' + error.message);
  }
}

// 更新最后更新时间
function updateLastUpdateTime() {
  const now = new Date();
  const timeString = now.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  document.getElementById('lastUpdate').textContent = timeString;
}

// 显示错误消息
function showError(message) {
  showMessage(message, 'error');
}

// 显示消息 (简单实现，实际可以使用 toast 组件)
function showMessage(message, type = 'info') {
  // 移除旧消息
  const oldMsg = document.querySelector('.toast-message');
  if (oldMsg) oldMsg.remove();

  const toast = document.createElement('div');
  toast.className = `toast-message toast-${type}`;
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 20px;
    background: ${type === 'success' ? '#48bb78' : type === 'error' ? '#f56565' : '#4299e1'};
    color: white;
    border-radius: 8px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    z-index: 1000;
    animation: slideIn 0.3s ease;
  `;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// 添加动画样式
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
`;
document.head.appendChild(style);