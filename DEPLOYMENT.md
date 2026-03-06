# 部署指南 - 股票财富助手

本文档提供完整的部署步骤和最佳实践。

## 目录

1. [环境要求](#环境要求)
2. [预部署检查](#预部署检查)
3. [部署方案对比](#部署方案对比)
4. [详细部署步骤](#详细部署步骤)
5. [配置测试](#配置测试)
6. [生产环境优化](#生产环境优化)
7. [监控与维护](#监控与维护)
8. [故障排除](#故障排除)

---

## 环境要求

### 后端服务器
- **操作系统**：Ubuntu 20.04+ / CentOS 8+ / Debian 11+
- **Node.js**：v18.x 或 v20.x（推荐 LTS）
- **内存**：≥ 512MB（建议 1GB+）
- **磁盘空间**：≥ 100MB
- **网络**：能够访问 Tavily API（outbound HTTPS）
- **权限**：sudo 或 root 权限（用于安装软件、配置防火墙）

### 域名（可选但推荐）
- 已备案域名（国内服务器）或国际域名
- SSL 证书（Let's Encrypt 免费）

---

## 预部署检查

### 1. 获取必要信息
- [ ] 服务器 IP 地址和 SSH 访问权限
- [ ] 域名（如有）已解析到服务器 IP
- [ ] Tavily API Key（[申请地址](https://tavily.com)）
- [ ] 选择的托管服务账户（Vercel/Netlify/GitHub）

### 2. 本地验证
```bash
# 确保项目可以本地运行
cd stock-wealth-assistant/backend
npm install
cp .env.example .env
# 编辑 .env 填入 TAVILY_API_KEY

# 启动测试
node index.js
# 访问 http://localhost:3000 确认页面正常
```

---

## 部署方案对比

| 方案 | 难度 | 成本 | 适合场景 |
|------|------|------|----------|
| **方案一：Vercel + 云服务器** | ⭐⭐ | 低 | 推荐！快速部署，前后端分离 |
| **方案二：单服务器全栈** | ⭐⭐⭐ | 低 | 简单架构，便于管理 |
| **方案三：Docker 部署** | ⭐⭐⭐⭐ | 中 | 团队协作，环境一致 |
| **方案四：Serverless** | ⭐⭐⭐⭐⭐ | 低 | 无服务器架构，弹性伸缩 |

**推荐选择方案一**：前端免费托管，后端低成本云服务器，性能稳定。

---

## 详细部署步骤

### 方案一：Vercel（前端）+ 云服务器（后端）

#### 步骤 1：准备云服务器

**1.1 购买并初始化服务器**
- 推荐平台：阿里云、腾讯云、AWS Lightsail、DigitalOcean
- 配置：1核CPU、2GB内存、40GB SSD
- 系统：Ubuntu 22.04 LTS

**1.2 SSH 登录服务器**
```bash
ssh root@your-server-ip
# 或
ssh ubuntu@your-server-ip
```

**1.3 更新系统**
```bash
apt update && apt upgrade -y
```

**1.4 安装 Node.js**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# 验证安装
node --version  # 应显示 v18.x
npm --version
```

**1.5 安装 PM2（进程管理）**
```bash
npm install -g pm2
```

**1.6 安装 Nginx（反向代理 + SSL）**
```bash
apt-get install nginx -y
```

**1.7 配置防火墙**
```bash
ufw allow ssh
ufw allow http
ufw allow https
ufw enable
```

#### 步骤 2：部署后端 API

**2.1 上传代码到服务器**
```bash
# 创建部署目录
mkdir -p /var/www/stock-assistant
cd /var/www/stock-assistant

# 上传代码（三选一）

# 方式 A：Git 克隆（推荐）
git clone <your-repo-url> .
# 如果使用私有仓库，配置 SSH 密钥

# 方式 B：SCP 上传
# 在本机执行：
# scp -r ./stock-wealth-assistant/backend user@server:/var/www/stock-assistant/

# 方式 C：直接编辑文件（适合快速测试）
nano index.js  # 粘贴后端代码
```

**2.2 配置环境变量**
```bash
cd /var/www/stock-assistant/backend
nano .env
```

填入：
```env
PORT=3000
NODE_ENV=production
TAVILY_API_KEY=tvly-your-actual-key-here
```

**保存并退出**（Ctrl+X, Y, Enter）

**2.3 安装依赖**
```bash
cd /var/www/stock-assistant/backend
npm install --production
```

**2.4 测试启动**
```bash
node index.js
```

看到 `Stock Wealth Assistant API is running on port 3000` 后，按 Ctrl+C 停止。

**2.5 配置 PM2 守护进程**
```bash
cd /var/www/stock-assistant/backend
pm2 start index.js --name "stock-api"
pm2 save
pm2 startup  # 按提示执行生成的命令
```

验证运行状态：
```bash
pm2 status
pm2 logs stock-api  # 查看日志
```

**2.6 测试 API 是否可访问**
```bash
# 在服务器本地测试
curl http://localhost:3000/api/dashboard

# 在其他机器测试（需配置防火墙开放 3000 端口）
# curl http://your-server-ip:3000/api/dashboard
```

#### 步骤 3：配置 Nginx 反向代理（推荐）

**3.1 创建 Nginx 配置文件**
```bash
nano /etc/nginx/sites-available/stock-api
```

内容：
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;  # 替换为你的域名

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

**3.2 启用站点**
```bash
ln -s /etc/nginx/sites-available/stock-api /etc/nginx/sites-enabled/
nginx -t  # 测试配置语法
```

**3.3 添加 SSL（Let's Encrypt）**
```bash
# 安装 Certbot
apt-get install certbot python3-certbot-nginx -y

# 获取证书
certbot --nginx -d api.yourdomain.com

# 自动续期测试
certbot renew --dry-run
```

**3.4 重启 Nginx**
```bash
systemctl restart nginx
```

**3.5 测试域名访问**
```bash
curl https://api.yourdomain.com/api/dashboard
```

应返回 JSON 数据。

#### 步骤 4：部署前端到 Vercel

**4.1 准备前端代码**
确保 `frontend/script.js` 中的 `API_BASE` 已设置为你的后端地址：
```javascript
const API_BASE = 'https://api.yourdomain.com';  // 修改这一行
```

**4.2 部署到 Vercel**

方式 A：Vercel CLI
```bash
# 安装 Vercel CLI
npm i -g vercel

# 在 frontend 目录部署
cd frontend
vercel --prod
# 按提示操作（选择 scope、确认部署等）
```

方式 B：GitHub + Vercel Dashboard
1. 将 `frontend` 文件夹推送到 GitHub 仓库
2. 登录 [Vercel](https://vercel.com)，导入仓库
3. 设置：
   - **Root Directory**: `frontend`
   - **Build Command**: 留空（纯静态）
   - **Output Directory**: 留空（index.html 在根目录）
4. 点击 Deploy

**4.3 配置自定义域名**（可选）
在 Vercel 项目设置中添加域名，如 `app.yourdomain.com`。

#### 步骤 5：跨域配置

如果你的前端和后端域名不同，需要确保后端已配置 CORS。我们的代码已内置 CORS 支持，无需额外配置。

测试跨域访问：
```bash
# 在浏览器开发者工具 Console 中测试
fetch('https://api.yourdomain.com/api/dashboard')
  .then(r => r.json())
  .then(console.log)
```

---

### 方案二：单服务器全栈部署（简化版）

#### 步骤 1：上传全部代码到服务器
```bash
mkdir -p /var/www/stock-app
cd /var/www/stock-app
# 上传整个项目
```

#### 步骤 2：合并前端到后端
```bash
cd backend
# 将前端文件复制到 public 目录
mkdir -p public
cp -r ../frontend/* public/
```

#### 步骤 3：修改后端配置
确保 `index.js` 中的静态文件服务指向 `public` 目录（默认已配置）。

#### 步骤 4：启动
```bash
npm install --production
pm2 start index.js --name "stock-app"
```

#### 步骤 5：配置 Nginx
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        # ... 其余配置相同
    }
}
```

访问 `https://yourdomain.com` 即可。

---

### 方案三：Docker 部署

#### 步骤 1：创建 Dockerfile

在 `backend/` 目录创建 `Dockerfile`：
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

CMD ["node", "index.js"]
```

#### 步骤 2：创建 docker-compose.yml（可选）
```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - TAVILY_API_KEY=${TAVILY_API_KEY}
    restart: always
```

#### 步骤 3：构建并运行
```bash
cd backend

# 单命令运行
docker build -t stock-assistant .
docker run -d \
  --name stock-api \
  -p 3000:3000 \
  --env-file .env \
  stock-assistant

# 或使用 docker-compose
docker-compose up -d
```

#### 步骤 4：挂载前端文件
```bash
docker cp ./frontend stock-api:/app/public/
```

---

## 配置测试

### 1. 测试后端 API
```bash
# 测试健康检查
curl https://api.yourdomain.com/api/dashboard | jq

# 预期输出包含 success: true 和股票数据
```

### 2. 测试前端
1. 访问前端 URL（如 `https://app.vercel.app`）
2. 页面应自动加载股票数据
3. 测试刷新按钮
4. 测试添加/删除股票功能

### 3. 手动测试 Tavily 集成
```bash
# 查看后端日志
pm2 logs stock-api

# 触发新闻搜索时，日志应显示 Tavily API 调用记录
```

---

## 生产环境优化

### 1. 性能优化
```javascript
// 在后端添加缓存（示例：使用 node-cache）
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 }); // 10分钟缓存

app.get('/api/dashboard', async (req, res) => {
  const cacheKey = 'dashboard';
  const cached = cache.get(cacheKey);
  if (cached) return res.json(cached);

  const data = await fetchData();
  cache.set(cacheKey, data);
  res.json(data);
});
```

### 2. 安全加固
- [ ] 配置 HTTPS（强制跳转）
- [ ] 启用防火墙（仅开放 80、443）
- [ ] 禁用 root SSH 登录
- [ ] 使用 SSH 密钥认证
- [ ] 定期更新系统 `apt update && apt upgrade`
- [ ] 配置 fail2ban 防止暴力破解

### 3. 监控告警
```bash
# PM2 监控
pm2 monit

# 查看应用日志
pm2 logs stock-api --lines 100

# 设置日志轮转
pm2 install pm2-logrotate
```

### 4. 备份策略
```bash
# 备份数据库（如使用 DB）
# 备份配置文件和股票列表
tar -czf backup-$(date +%Y%m%d).tar.gz /var/www/stock-assistant/backend/
```

---

## 监控与维护

### 日常检查清单
- [ ] PM2 进程是否运行 `pm2 status`
- [ ] 磁盘空间 `df -h`
- [ ] 内存使用 `free -h`
- [ ] Nginx 错误日志 `tail -f /var/log/nginx/error.log`
- [ ] 应用日志 `pm2 logs stock-api`

### 自动监控脚本
创建 `healthcheck.sh`：
```bash
#!/bin/bash
if ! curl -s https://api.yourdomain.com/api/dashboard | grep -q "success"; then
  echo "服务异常，重启中..."
  pm2 restart stock-api
  # 发送通知（可选）
fi
```

添加到 crontab（每5分钟）：
```bash
crontab -e
*/5 * * * * /path/to/healthcheck.sh
```

---

## 故障排除

### 问题 1：API 返回 500 错误
**排查**：
1. 查看日志 `pm2 logs stock-api`
2. 检查环境变量 `echo $TAVILY_API_KEY`
3. 确保 Tavily 配额未耗尽

### 问题 2：前端无法访问后端
**排查**：
1. 检查 CORS 配置
2. 验证 Nginx 代理配置
3. 测试后端直连：`curl http://localhost:3000/api/dashboard`
4. 检查防火墙：`ufw status`

### 问题 3：新闻数据为空
**排查**：
1. 检查 Tavily API Key 是否有效
2. 查看 API 响应：`pm2 logs stock-api`
3. 测试手动搜索：`curl -X POST ...`
4. 可能股票关键词太新，新闻未收录

### 问题 4：部署后样式丢失
**原因**：静态文件路径错误
**解决**：
1. 确认前端文件已复制到 `backend/public/`
2. 检查 `index.js` 中 `express.static('../frontend')` 路径
3. 浏览器 DevTools → Network 查看资源加载状态

### 问题 5：PM2 开机不启动
**解决**：
```bash
pm2 startup  # 重新生成启动命令
pm2 save
```

---

## 成本估算

| 项目 | 费用（月） | 说明 |
|------|-----------|------|
| 云服务器 | ¥20-50 | 1核2G 最低配置 |
| 域名 | ¥0-60 | 已有域名免费，新购约 ¥60/年 |
| Tavily API | 免费额度 | 每月 1000 次免费搜索 |
| 前端托管 | 免费 | Vercel/Netlify/GitHub Pages |
| SSL 证书 | 免费 | Let's Encrypt |

**总计**：最低约 **¥20-50/月**（仅服务器成本）

---

## 后续扩展建议

1. **数据持久化**：使用 SQLite/MySQL 存储用户配置和历史新闻
2. **用户系统**：添加登录注册，每人独立配置
3. **订阅推送**：邮件/钉钉/机器人推送重要新闻
4. **图表展示**：集成 Chart.js 或 ECharts 显示价格走势
5. **多语言**：支持中英文切换
6. **API 限流**：防止滥用
7. **CI/CD**：GitHub Actions 自动部署

---

## 帮助与支持

- 查看项目 README.md
- 检查日志文件：`pm2 logs stock-api`
- 提交 GitHub Issue

祝你部署顺利！🚀