# 股票财富助手

一个简洁高效的股票信息追踪与新闻分析平台，帮助投资者快速获取多只股票的最新动态和行业新闻。

## 功能特性

- 📊 **多股票追踪**：同时跟踪多只股票，实时展示价格、涨跌幅、成交量等关键指标
- 📰 **智能新闻聚合**：使用 Tavily API 自动搜索每只股票的最新行业新闻和公司动态
- 🔍 **影响分析**：基于规则引擎分析新闻对股票的潜在影响（积极/消极/中性）
- ⚙️ **配置管理**：灵活添加/删除股票，支持模糊检索（股票代码或名称）
- 🔄 **一键刷新**：支持手动刷新更新所有数据
- 📱 **响应式设计**：优雅的渐变UI，适配桌面和移动设备

## 默认跟踪

系统默认跟踪以下股票：
- 阳光电源 (300274.SZ)
- 立讯精密 (002475.SZ)

## 技术架构

### 后端
- **Node.js + Express**：轻量级 API 服务器
- **Tavily API**：智能新闻搜索
- **CORS 支持**：跨域请求处理
- **免费数据源**：模拟股票数据（生产环境可接入真实 API）

### 前端
- **Vanilla JavaScript**：无框架依赖，快速部署
- **响应式 CSS**：现代渐变设计，移动友好
- **纯静态文件**：可部署到任何静态托管服务

### 部署架构
```
用户浏览器 → 静态托管（前端） → 云服务器（后端API） → Tavily API
```

## 快速开始

### 1. 克隆项目
```bash
git clone <repository-url>
cd stock-wealth-assistant
```

### 2. 配置环境变量

在 `backend` 目录创建 `.env` 文件：

```env
PORT=3000
TAVILY_API_KEY=your_tavily_api_key_here
NODE_ENV=production
```

> **重要**：TAVILY_API_KEY 是必需的环境变量。申请地址：[Tavily官网](https://tavily.com)

### 3. 安装依赖
```bash
cd backend
npm install
```

### 4. 本地运行
```bash
# 开发模式
npm run dev

# 或直接启动
node index.js
```

访问 http://localhost:3000 查看应用。

### 5. 测试 API
```bash
# 获取所有股票数据
curl http://localhost:3000/api/dashboard

# 搜索股票
curl -X POST http://localhost:3000/api/stocks/search \
  -H "Content-Type: application/json" \
  -d '{"keyword":"阳光"}'

# 添加股票
curl -X POST http://localhost:3000/api/stocks \
  -H "Content-Type: application/json" \
  -d '{"code":"000001.SZ","name":"平安银行"}'
```

## 部署指南

### 方案一：前端部署 + 后端云服务器（推荐）

#### 后端部署（云服务器）

1. **准备服务器**（推荐配置：1核2G，Ubuntu 20.04+）
   ```bash
   # SSH 登录服务器
   ssh user@your-server-ip
   ```

2. **上传代码**
   ```bash
   # 方式1：使用 Git
   git clone <repository-url>
   cd stock-wealth-assistant/backend

   # 方式2：使用 SCP 上传
   scp -r ./backend user@your-server-ip:/home/stock-wealth-assistant/
   ```

3. **安装 Node.js**（如未安装）
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

4. **配置环境变量**
   ```bash
   cd /home/stock-wealth-assistant/backend
   cp .env.example .env
   nano .env  # 编辑填入 TAVILY_API_KEY
   ```

5. **安装依赖并启动**
   ```bash
   npm install --production
   node index.js
   ```

6. **使用 PM2 管理进程**（推荐）
   ```bash
   sudo npm install -g pm2
   pm2 start index.js --name "stock-assistant"
   pm2 save
   pm2 startup  # 设置开机自启
   ```

7. **配置 Nginx 反向代理**（可选，提供 HTTPS）
   ```nginx
   server {
       listen 80;
       server_name api.yourdomain.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

#### 前端部署（静态托管）

选择以下任一平台免费部署：

##### Vercel（推荐，零配置）
```bash
# 在项目根目录
npm i -g vercel
vercel --prod
```
或连接 GitHub 仓库，自动部署。

##### Netlify
1. 注册 [Netlify](https://netlify.com)
2. 拖拽 `frontend` 文件夹到仪表板
3. 设置发布目录为 `/frontend`
4. 配置环境变量（如需自定义 API 地址）

##### GitHub Pages
```bash
# 在 frontend 目录
git init
git add .
git commit -m "Deploy frontend"
git push -u origin main
# 在仓库设置中启用 Pages，来源选择 /frontend 目录
```

**注意**：如果前端和后端不同域名，需要修改 `frontend/script.js` 中的 `API_BASE` 为你的后端 API 地址（如 `https://api.yourdomain.com`）。

### 方案二：单服务器全栈部署

将前后端部署在同一服务器：

1. **复制前端文件到后端 static 目录**
   ```bash
   cp -r frontend/* backend/public/
   ```

2. **修改后端配置**
   ```javascript
   // 在 backend/index.js 中启用静态文件服务
   app.use(express.static('public'));
   ```

3. **启动后端，统一访问**
   ```
   http://your-server:3000
   ```

### 方案三：Docker 部署

创建 `backend/Dockerfile`：
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "index.js"]
```

构建并运行：
```bash
cd backend
docker build -t stock-assistant .
docker run -p 3000:3000 --env-file .env stock-assistant
```

## 自定义开发

### 接入真实股票数据

修改 `backend/index.js` 中的 `getStockData` 函数：

```javascript
async function getStockData(stockCode) {
  // 示例：接入新浪财经 API
  const response = await axios.get(`https://hq.sinajs.cn/list=${stockCode}`);
  // 解析响应数据...
  return parsedData;
}
```

### 扩展新闻来源

修改 `searchStockNews` 函数，添加更多数据源或自定义爬虫。

### 添加更多分析维度

在 `analyzeImpact` 函数中添加更多关键词规则或集成机器学习模型。

## 项目结构
```
stock-wealth-assistant/
├── backend/
│   ├── index.js          # Express 主服务器
│   ├── package.json
│   ├── .env.example      # 环境变量模板
│   └── routes/           # （可选）路由模块
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── .gitignore
└── README.md
```

## API 文档

### GET /api/stocks
获取所有跟踪的股票及其最新数据

### GET /api/stocks/:code
获取单个股票的详细信息和新闻

### GET /api/dashboard
获取仪表板数据（所有股票及最新3条新闻）

### POST /api/stocks/search
搜索股票（模糊匹配代码或名称）
```json
{ "keyword": "阳光" }
```

### POST /api/stocks
添加股票到跟踪列表
```json
{ "code": "300274.SZ", "name": "阳光电源" }
```

### DELETE /api/stocks/:code
从跟踪列表删除股票

## 安全建议

1. **保护 API 密钥**：不要将 `.env` 提交到版本控制
2. **使用 HTTPS**：生产环境务必配置 SSL/TLS
3. **限制请求频率**：建议在后端添加 rate limiting
4. **环境隔离**：不同环境使用不同的 Tavily API Key
5. **定期更新依赖**：关注安全漏洞公告

## 故障排除

| 问题 | 解决方案 |
|------|---------|
| Tavily API 返回错误 | 检查 API_KEY 是否正确、配额是否充足 |
| 股票数据为 0 | 检查数据源 API 是否可用，或使用模拟数据 |
| 前端无法访问后端 | 检查 CORS 配置或跨域设置 |
| 部署后无法刷新 | 检查网络连接和防火墙规则 |
| 新闻内容为空 | 检查 Tavily 查询是否有效，尝试更换关键词 |

## 许可证

MIT License

## 更新日志

### v1.0.0 (2026-03-06)
- ✨ 初始版本发布
- 📊 实现多股票追踪和实时数据展示
- 📰 集成 Tavily API 新闻搜索
- 🔍 支持股票模糊搜索和配置管理
- 🎨 现代渐变UI设计
- 📱 响应式布局
- 📦 完整部署文档

---

## 联系支持

如有问题或建议，请提交 Issue 或联系开发团队。