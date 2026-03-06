# 快速开始指南

5分钟快速部署你的股票财富助手！

## 前置条件

- Node.js 18+ （本地开发）
- Tavily API Key [免费申请](https://tavily.com)
- 一台云服务器（生产部署，可选）

---

## 本地运行（开发测试）

```bash
# 1. 进入后端目录
cd stock-wealth-assistant/backend

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env，填入你的 TAVILY_API_KEY

# 4. 启动服务
npm start

# 5. 打开浏览器访问
http://localhost:3000
```

✅ 完成！你现在应该在本地看到股票财富助手页面。

---

## 快速部署到生产环境

### 方案 A：Vercel + 云服务器（推荐）

**10分钟快速部署流程：**

#### 1️⃣ 部署后端到云服务器

```bash
# SSH 登录你的服务器
ssh user@your-server-ip

# 安装 Node.js 和 PM2
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2

# 上传代码
git clone <your-repo-url>
cd stock-wealth-assistant/backend
npm install --production

# 配置环境变量
nano .env  # 填入 TAVILY_API_KEY

# 启动服务
pm2 start index.js --name "stock-api"
pm2 save
pm2 startup
```

#### 2️⃣ 配置 Nginx 反向代理

```bash
sudo nano /etc/nginx/sites-available/stock-api
```

粘贴：
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;  # 修改为你的域名

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/stock-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# 添加 SSL（Let's Encrypt）
sudo apt-get install certbot python3-certbot-nginx -y
sudo certbot --nginx -d api.yourdomain.com
```

#### 3️⃣ 部署前端到 Vercel

```bash
# 安装 Vercel CLI
npm i -g vercel

# 进入 frontend 目录
cd frontend

# 部署
vercel --prod
```

按照提示操作，完成后你会得到一个前端 URL（如 `https://stock-assistant.vercel.app`）。

#### 4️⃣ 配置 API 地址

编辑 `frontend/script.js`，将第 3 行的 `API_BASE` 修改为你的后端域名：

```javascript
const API_BASE = 'https://api.yourdomain.com';  // 你的后端域名
```

重新部署前端即可。

---

### 方案 B：单服务器全部部署（最简）

```bash
# 1. 上传整个项目到服务器
mkdir -p /var/www/stock-app
cd /var/www/stock-app
# 上传所有文件

# 2. 合并前端
cd backend
mkdir -p public
cp -r ../frontend/* public/

# 3. 修改 index.js 确保有这一行（默认已有）
# app.use(express.static('../frontend'));

# 4. 配置并启动
npm install --production
cp .env.example .env
nano .env  # 填入 TAVILY_API_KEY

pm2 start index.js --name "stock-app"
pm2 save
pm2 startup

# 5. Nginx 配置同上（端口 3000）
```

访问服务器 IP 或域名即可。

---

## 验证部署

### 测试后端 API
```bash
curl https://api.yourdomain.com/api/dashboard | jq
```

应返回 JSON 格式的股票数据。

### 测试前端
访问前端 URL，页面应显示两只默认股票（阳光电源、立讯精密）及其最新动态。

---

## 常见问题

**Q: Tavily API 返回错误？**
A: 检查 `.env` 中的 API_KEY 是否正确，配额是否充足。

**Q: 前端无法加载数据？**
A: 1. 检查跨域（后端已配置 CORS）
   2. 检查 API_BASE 是否指向正确的后端地址
   3. 浏览器开发者工具查看 Network 请求

**Q: 新闻数据为空？**
A: Tavily 搜索需要时间，首次可能无结果。尝试搜索热门股票，或检查 API 日志。

**Q: 如何添加更多股票？**
A: 在页面"添加股票"区域搜索股票代码或名称，点击选择后确认添加。

---

## 下一步

- 查看完整 [README.md](./README.md) 了解所有功能
- 阅读 [DEPLOYMENT.md](./DEPLOYMENT.md) 了解高级配置和优化
- 接入真实股票数据源（见 README 自定义开发章节）

---

## 需要帮助？

- 检查项目 Issues
- 查看 API 日志：`pm2 logs stock-api`
- 浏览器控制台查看错误信息

祝你部署顺利！🚀