const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// 加载环境变量 - 根据环境选择配置文件
const envFile = process.env.NODE_ENV === 'local' ? '.env.local' : '.env';
dotenv.config({ path: envFile });
console.log(`使用配置文件: ${envFile}`);

// 导入配置和模型
const { testConnection, sequelize } = require('./src/config/database');
const models = require('./src/models');

// 导入路由
const materialRoutes = require('./src/routes/materials');
const productRoutes = require('./src/routes/products');
const douyinRoutes = require('./src/routes/douyin');
const calculationRoutes = require('./src/routes/calculations');
const logRoutes = require('./src/routes/logs');
const importRoutes = require('./src/routes/import');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API路由
app.use('/api/materials', materialRoutes);
app.use('/api/products', productRoutes);
app.use('/api/douyin', douyinRoutes);
app.use('/api/calculations', calculationRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/import', importRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// 同步数据库并启动服务器
const startServer = async () => {
  try {
    // 测试数据库连接
    await testConnection();
    
    // 同步模型（创建表）
    await sequelize.sync({ alter: true });
    console.log('数据库表同步完成');
    
    // 启动服务器
    app.listen(PORT, () => {
      console.log(`服务器运行在端口 ${PORT}`);
      console.log(`API地址: http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('启动服务器失败:', error);
    process.exit(1);
  }
};

startServer();
