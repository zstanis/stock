FROM node:18-alpine

WORKDIR /app

# 复制 package 文件
COPY package*.json ./

# 安装依赖（生产环境）
RUN npm ci --only=production && npm cache clean --force

# 复制源代码
COPY . .

# 创建 public 目录并复制前端文件
RUN mkdir -p public && cp -r ../frontend/* public/

# 暴露端口
EXPOSE 3000

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/dashboard', (r) => {if(r.statusCode===200)process.exit(0);else process.exit(1)})"

# 启动应用
CMD ["node", "index.js"]