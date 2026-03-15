const aiPackageLibraryService = require('../services/aiPackageLibraryService');
const salesAnalysisService = require('../services/salesAnalysisService');
const deepseekService = require('../services/deepseekService');
const { Material, Product, ProductMaterial, DouyinPackage } = require('../models');

class AIStreamController {
  async generatePackageStream(req, res) {
    const { constraints } = req.body;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    const sendStep = (step, data = {}) => {
      res.write(`data: ${JSON.stringify({ step, ...data })}\n\n`);
    };

    try {
      sendStep('start', { message: '开始生成套餐...' });

      if (!constraints || !constraints.minProfitRate) {
        sendStep('error', { message: '缺少约束条件参数' });
        return res.end();
      }

      const formattedConstraints = {
        minProfitRate: parseFloat(constraints.minProfitRate) || 30,
        servings: parseInt(constraints.servings) || 1,
        userPrompt: constraints.userPrompt || '',
        aiConfig: constraints.aiConfig || {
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

      sendStep('fetch_products', { message: '正在获取产品数据...' });
      const products = await Product.findAll({
        attributes: ['id', 'name', 'category', 'unitCost'],
        order: [['category', 'ASC'], ['name', 'ASC']]
      });
      sendStep('fetch_products_done', { message: `获取到 ${products.length} 种产品`, count: products.length });

      sendStep('fetch_packages', { message: '正在获取现有套餐数据...' });
      const douyinPackages = await DouyinPackage.findAll({
        attributes: ['id', 'name', 'salePrice', 'linkedProducts']
      });
      sendStep('fetch_packages_done', { message: `获取到 ${douyinPackages.length} 个抖音套餐`, count: douyinPackages.length });

      sendStep('fetch_ai_library', { message: '正在获取AI成功案例...' });
      const aiLibraryPackages = await aiPackageLibraryService.getPopularPackages(15);
      sendStep('fetch_ai_library_done', { message: `获取到 ${aiLibraryPackages.length} 个成功案例`, count: aiLibraryPackages.length });

      sendStep('analyze_sales', { message: '正在分析销售数据...' });
      let salesInsights = null;
      try {
        salesInsights = await salesAnalysisService.getAIInsights();
        sendStep('analyze_sales_done', { 
          message: `分析完成！热销TOP: ${salesInsights.summary.topProduct}`,
          summary: salesInsights.summary
        });
      } catch (e) {
        sendStep('analyze_sales_skip', { message: '销售数据暂未导入，跳过此步骤' });
      }

      sendStep('build_context', { message: '正在构建AI上下文...' });
      const context = {
        products: products.map(p => ({
          id: p.id,
          name: p.name,
          category: p.category,
          unitCost: parseFloat(p.unitCost)
        })),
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

      sendStep('call_ai', { message: '正在调用AI生成套餐方案...' });
      const recommendation = await deepseekService.generatePackageRecommendation(context);
      sendStep('call_ai_done', { message: `AI生成完成: ${recommendation.packageName}` });

      sendStep('save_to_library', { message: '正在保存到AI套餐库...' });
      try {
        await aiPackageLibraryService.savePackage(recommendation, formattedConstraints);
        sendStep('save_to_library_done', { message: '保存成功' });
      } catch (saveError) {
        sendStep('save_to_library_skip', { message: '保存跳过' });
      }

      sendStep('done', { data: recommendation });
      res.end();

    } catch (error) {
      console.error('生成套餐失败:', error);
      sendStep('error', { message: error.message || '生成失败' });
      res.end();
    }
  }
}

module.exports = new AIStreamController();
