const deepseekService = require('../services/deepseekService');
const aiPackageLibraryService = require('../services/aiPackageLibraryService');
const salesAnalysisService = require('../services/salesAnalysisService');
const { Material, Product, ProductMaterial, DouyinPackage } = require('../models');

/**
 * AI控制器
 * 处理AI相关的HTTP请求
 */
class AIController {
  /**
   * 生成套餐搭配建议
   * POST /api/ai/generate-package
   */
  async generatePackage(req, res) {
    try {
      const { constraints } = req.body;
      
      // 验证请求参数
      if (!constraints) {
        return res.status(400).json({
          code: 400,
          message: '缺少约束条件参数'
        });
      }

      if (!constraints.minProfitRate || constraints.minProfitRate < 0 || constraints.minProfitRate > 100) {
        return res.status(400).json({
          code: 400,
          message: '最低毛利率必须在0-100之间'
        });
      }

      console.log('开始生成套餐建议，约束条件:', JSON.stringify(constraints));

      // 格式化约束条件（包含AI配置）
      const formattedConstraints = {
        minProfitRate: parseFloat(constraints.minProfitRate) || 30,
        servings: parseInt(constraints.servings) || 1,
        userPrompt: constraints.userPrompt || '', // 用户输入的AI提示词
        aiConfig: constraints.aiConfig || { // AI生成配置
          creativity: 7,
          priceStrategy: 'balanced',
          focusOn: 'balance',
          considerTimeSlot: false,
          deepAnalysis: true,
          learningDepth: 10,
          stylePreference: 'trendy',
          targetAudience: 'general'
        }
      };

      console.log('AI配置:', JSON.stringify(formattedConstraints.aiConfig));

      // 直接调用AI生成新套餐（不查库，库只作为AI学习参考）
      console.log('调用AI生成新套餐...');

      // 获取所有产品数据
      const products = await Product.findAll({
        attributes: ['id', 'name', 'category', 'unitCost'],
        order: [['category', 'ASC'], ['name', 'ASC']]
      });

      // 获取所有抖音套餐数据（用于学习搭配模式）
      const douyinPackages = await DouyinPackage.findAll({
        attributes: ['id', 'name', 'salePrice', 'linkedProducts']
      });

      // 获取AI套餐库中的成功案例（用于深度学习）
      const aiLibraryPackages = await aiPackageLibraryService.getPopularPackages(15);

      // 获取真实销售数据洞察（新增）
      let salesInsights = null;
      try {
        salesInsights = await salesAnalysisService.getAIInsights();
        console.log('获取销售数据洞察成功:', salesInsights.summary);
      } catch (e) {
        console.warn('获取销售数据洞察失败，将跳过:', e.message);
      }

      console.log(`获取到 ${products.length} 种产品, ${douyinPackages.length} 个抖音套餐, ${aiLibraryPackages.length} 个AI成功案例`);

      // 构建上下文（包含AI配置和销售数据）
      const context = {
        products: products.map(p => ({
          id: p.id,
          name: p.name,
          category: p.category,
          unitCost: parseFloat(p.unitCost)
        })),
        // 抖音现有套餐
        existingPackages: douyinPackages.map(pkg => {
          let linkedProducts = [];
          try {
            linkedProducts = typeof pkg.linkedProducts === 'string' 
              ? JSON.parse(pkg.linkedProducts) 
              : pkg.linkedProducts || [];
          } catch (e) {
            linkedProducts = [];
          }
          return {
            name: pkg.name,
            salePrice: parseFloat(pkg.salePrice),
            productCount: linkedProducts.length,
            products: linkedProducts.map(p => p.productName || p.name).filter(Boolean)
          };
        }),
        // AI库中的成功案例（供深度学习）
        aiLibraryPackages: aiLibraryPackages.map(pkg => ({
          name: pkg.packageName,
          description: pkg.description,
          totalCost: parseFloat(pkg.totalCost),
          suggestedPrice: parseFloat(pkg.suggestedPrice),
          profitRate: parseFloat(pkg.profitRate),
          productCount: pkg.products ? pkg.products.length : 0,
          products: pkg.products ? pkg.products.map(p => p.productName || p.name).filter(Boolean) : [],
          usageCount: pkg.usageCount,
          rating: pkg.rating,
          tags: pkg.tags
        })),
        constraints: formattedConstraints,
        aiConfig: formattedConstraints.aiConfig,
        salesInsights: salesInsights
      };

      // 调用DeepSeek服务生成新套餐
      const recommendation = await deepseekService.generatePackageRecommendation(context);

      // 3. 将新生成的套餐保存到库中
      try {
        await aiPackageLibraryService.savePackage(recommendation, formattedConstraints);
        console.log('新套餐已保存到AI套餐库');
      } catch (saveError) {
        console.error('保存套餐到库失败:', saveError);
        // 不影响返回结果
      }

      console.log('套餐建议生成成功:', recommendation.packageName);

      res.json({
        code: 200,
        message: 'success',
        data: recommendation
      });

    } catch (error) {
      console.error('生成套餐建议失败:', error);
      
      // 根据错误类型返回不同状态码
      let statusCode = 500;
      if (error.message.includes('API KEY')) {
        statusCode = 503; // 服务不可用
      } else if (error.message.includes('超时')) {
        statusCode = 504; // 网关超时
      }

      res.status(statusCode).json({
        code: statusCode,
        message: error.message || '生成套餐建议失败'
      });
    }
  }

  /**
   * 获取数据摘要
   * GET /api/ai/data-summary
   */
  async getDataSummary(req, res) {
    try {
      const [productCount, packageCount] = await Promise.all([
        Product.count(), // 获取所有产品数量
        DouyinPackage.count() // 获取抖音套餐数量
      ]);

      res.json({
        code: 200,
        message: 'success',
        data: {
          productCount,
          packageCount, // 抖音套餐数量
          lastUpdated: Date.now()
        }
      });
    } catch (error) {
      console.error('获取数据摘要失败:', error);
      res.status(500).json({
        code: 500,
        message: '获取数据摘要失败'
      });
    }
  }

  /**
   * 获取AI生成历史
   * GET /api/ai/package-history
   * 
   * 注意：当前版本使用内存缓存，如需持久化存储，需要创建数据库表
   */
  async getPackageHistory(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const pageSize = parseInt(req.query.pageSize) || 20;

      // TODO: 如需持久化存储，需要创建 ai_package_history 表
      // 当前返回空列表
      res.json({
        code: 200,
        message: 'success',
        data: {
          list: [],
          total: 0,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取AI生成历史失败:', error);
      res.status(500).json({
        code: 500,
        message: '获取AI生成历史失败'
      });
    }
  }

  /**
   * 获取DeepSeek服务状态
   * GET /api/ai/status
   */
  async getStatus(req, res) {
    try {
      const apiKey = process.env.DEEPSEEK_API_KEY;
      const isConfigured = apiKey && apiKey !== 'your_api_key_here';
      
      // 获取缓存统计
      const cacheStats = deepseekService.getCacheStats();

      res.json({
        code: 200,
        message: 'success',
        data: {
          isConfigured,
          model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
          cacheStats
        }
      });
    } catch (error) {
      console.error('获取AI服务状态失败:', error);
      res.status(500).json({
        code: 500,
        message: '获取AI服务状态失败'
      });
    }
  }

  /**
   * 清除DeepSeek缓存
   * POST /api/ai/clear-cache
   */
  async clearCache(req, res) {
    try {
      deepseekService.clearCache();
      res.json({
        code: 200,
        message: 'success',
        data: { cleared: true }
      });
    } catch (error) {
      console.error('清除缓存失败:', error);
      res.status(500).json({
        code: 500,
        message: '清除缓存失败'
      });
    }
  }

  /**
   * 获取AI套餐库统计
   * GET /api/ai/library-stats
   */
  async getLibraryStats(req, res) {
    try {
      const stats = await aiPackageLibraryService.getStats();
      res.json({
        code: 200,
        message: 'success',
        data: stats
      });
    } catch (error) {
      console.error('获取套餐库统计失败:', error);
      res.status(500).json({
        code: 500,
        message: '获取套餐库统计失败'
      });
    }
  }

  /**
   * 获取热门套餐
   * GET /api/ai/popular-packages
   */
  async getPopularPackages(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const packages = await aiPackageLibraryService.getPopularPackages(limit);
      res.json({
        code: 200,
        message: 'success',
        data: packages
      });
    } catch (error) {
      console.error('获取热门套餐失败:', error);
      res.status(500).json({
        code: 500,
        message: '获取热门套餐失败'
      });
    }
  }

  /**
   * 评分套餐
   * POST /api/ai/rate-package
   */
  async ratePackage(req, res) {
    try {
      const { id, rating } = req.body;
      if (!id || !rating || rating < 1 || rating > 5) {
        return res.status(400).json({
          code: 400,
          message: '参数错误，需要提供id和1-5的评分'
        });
      }
      await aiPackageLibraryService.ratePackage(id, rating);
      res.json({
        code: 200,
        message: 'success',
        data: { rated: true }
      });
    } catch (error) {
      console.error('评分失败:', error);
      res.status(500).json({
        code: 500,
        message: '评分失败'
      });
    }
  }

  /**
   * 采纳套餐
   * POST /api/ai/adopt-package
   */
  async adoptPackage(req, res) {
    try {
      const { id } = req.body;
      if (!id) {
        return res.status(400).json({
          code: 400,
          message: '参数错误，需要提供id'
        });
      }
      await aiPackageLibraryService.adoptPackage(id);
      res.json({
        code: 200,
        message: 'success',
        data: { adopted: true }
      });
    } catch (error) {
      console.error('采纳套餐失败:', error);
      res.status(500).json({
        code: 500,
        message: '采纳套餐失败'
      });
    }
  }
}

module.exports = new AIController();
