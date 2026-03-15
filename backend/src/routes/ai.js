const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const aiStreamController = require('../controllers/aiStreamController');
const chatAIController = require('../controllers/chatAIController');
const orderImportService = require('../services/orderImportService');
const salesAnalysisService = require('../services/salesAnalysisService');
const { aiRateLimiter } = require('../middleware/rateLimiter');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'orders-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.xlsx' || ext === '.xls') {
      cb(null, true);
    } else {
      cb(new Error('只支持Excel文件(.xlsx, .xls)'));
    }
  },
  limits: { fileSize: 50 * 1024 * 1024 }
});

router.get('/data-summary', aiController.getDataSummary);

router.post('/generate-package', aiRateLimiter, aiController.generatePackage);

router.post('/generate-package-stream', aiRateLimiter, aiStreamController.generatePackageStream);

router.get('/package-history', aiController.getPackageHistory);

router.get('/status', aiController.getStatus);

router.post('/clear-cache', aiController.clearCache);

router.get('/library-stats', aiController.getLibraryStats);

router.get('/popular-packages', aiController.getPopularPackages);

router.post('/rate-package', aiController.ratePackage);

router.post('/adopt-package', aiController.adoptPackage);

// ========== 订单数据导入相关 ==========

router.post('/import-orders', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        code: 400,
        message: '请上传Excel文件'
      });
    }

    console.log('开始导入订单文件:', req.file.path);
    const result = await orderImportService.importFromExcel(req.file.path);

    res.json({
      code: 200,
      message: '导入成功',
      data: result
    });
  } catch (error) {
    console.error('导入订单失败:', error);
    res.status(500).json({
      code: 500,
      message: error.message || '导入失败'
    });
  }
});

router.get('/import-stats', async (req, res) => {
  try {
    const stats = await orderImportService.getImportStats();
    res.json({
      code: 200,
      message: 'success',
      data: stats
    });
  } catch (error) {
    console.error('获取导入统计失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取统计失败'
    });
  }
});

// ========== 销售数据分析相关 ==========

router.get('/sales-insights', async (req, res) => {
  try {
    const insights = await salesAnalysisService.getAIInsights();
    res.json({
      code: 200,
      message: 'success',
      data: insights
    });
  } catch (error) {
    console.error('获取销售洞察失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取销售洞察失败'
    });
  }
});

router.get('/hot-products', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const products = await salesAnalysisService.getHotProducts(limit);
    res.json({
      code: 200,
      message: 'success',
      data: products
    });
  } catch (error) {
    console.error('获取热销产品失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取热销产品失败'
    });
  }
});

router.get('/time-slot-analysis', async (req, res) => {
  try {
    const analysis = await salesAnalysisService.getTimeSlotAnalysis();
    res.json({
      code: 200,
      message: 'success',
      data: analysis
    });
  } catch (error) {
    console.error('获取时段分析失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取时段分析失败'
    });
  }
});

router.get('/channel-analysis', async (req, res) => {
  try {
    const analysis = await salesAnalysisService.getChannelAnalysis();
    res.json({
      code: 200,
      message: 'success',
      data: analysis
    });
  } catch (error) {
    console.error('获取渠道分析失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取渠道分析失败'
    });
  }
});

router.get('/weekly-trend', async (req, res) => {
  try {
    const trend = await salesAnalysisService.getWeeklyTrend();
    res.json({
      code: 200,
      message: 'success',
      data: trend
    });
  } catch (error) {
    console.error('获取周趋势失败:', error);
    res.status(500).json({
      code: 500,
      message: '获取周趋势失败'
    });
  }
});

// ========== 对话式AI相关 ==========

// 创建新对话会话
router.post('/chat/session', chatAIController.createSession);

// 发送消息
router.post('/chat/:sessionId/message', aiRateLimiter, chatAIController.sendMessage);

// 获取对话历史
router.get('/chat/:sessionId/history', chatAIController.getHistory);

// 获取当前套餐
router.get('/chat/:sessionId/package', chatAIController.getCurrentPackage);

// 清空对话
router.post('/chat/:sessionId/clear', chatAIController.clearSession);

// 删除会话
router.delete('/chat/:sessionId', chatAIController.deleteSession);

// 获取会话统计
router.get('/chat-stats', chatAIController.getStats);

module.exports = router;
