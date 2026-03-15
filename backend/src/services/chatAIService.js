const { v4: uuidv4 } = require('uuid');
const NodeCache = require('node-cache');
const axios = require('axios');
const { Product } = require('../models');
const salesAnalysisService = require('./salesAnalysisService');
const deepseekService = require('./deepseekService');

/**
 * 对话式AI套餐服务
 * 基于DeepSeek AI实现真正的智能对话
 */
class ChatAIService {
  constructor() {
    this.sessions = new NodeCache({ stdTTL: 7200, checkperiod: 600 });
    this.maxRounds = 30;
    
    // DeepSeek配置
    this.apiKey = process.env.DEEPSEEK_API_KEY;
    this.baseURL = 'https://api.deepseek.com/v1';
    this.model = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 60000
    });
  }

  createSession(userId = null) {
    const sessionId = uuidv4();
    const session = {
      id: sessionId,
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      messages: [],
      context: {
        constraints: {
          servings: null,
          minProfitRate: 30,
          userPrompt: '',
          aiConfig: this.getDefaultAIConfig()
        },
        generatedPackages: [],
        selectedPackage: null,
        state: 'idle',
        collectedInfo: {}
      }
    };
    
    this.sessions.set(sessionId, session);
    return session;
  }

  getSession(sessionId) {
    return this.sessions.get(sessionId);
  }

  /**
   * 发送消息 - 使用DeepSeek AI理解意图并生成回复
   */
  async sendMessage(sessionId, message) {
    const session = this.getSession(sessionId);
    if (!session) {
      throw new Error('会话不存在或已过期');
    }

    // 添加用户消息
    session.messages.push({
      id: uuidv4(),
      role: 'user',
      content: message,
      timestamp: new Date()
    });

    try {
      // 调用DeepSeek AI理解用户意图并生成回复
      const aiResponse = await this.callDeepSeekForDialogue(session, message);
      
      // 根据AI的意图判断执行什么操作
      let result;
      switch (aiResponse.intent) {
        case 'query_sales_data':
          result = await this.handleSalesDataQuery(aiResponse.queryType, session);
          break;
        case 'generate_package':
          result = await this.handleGeneratePackage(session, aiResponse);
          break;
        case 'refine_package':
          result = await this.handleRefinePackage(session, message, aiResponse);
          break;
        case 'save_package':
          result = this.handleSavePackage(session);
          break;
        default:
          // 普通对话回复
          result = {
            text: aiResponse.reply,
            newState: session.context.state
          };
      }

      // 更新约束条件（如果AI提取到了）
      if (aiResponse.extractedConstraints) {
        this.updateConstraints(session, aiResponse.extractedConstraints);
      }

      // 添加AI回复到消息历史
      const assistantMessage = {
        id: uuidv4(),
        role: 'assistant',
        content: result.text,
        timestamp: new Date(),
        metadata: {
          intent: aiResponse.intent,
          hasPackage: !!result.package,
          actions: result.actions || aiResponse.suggestedActions || []
        }
      };
      session.messages.push(assistantMessage);
      session.updatedAt = new Date();
      if (result.newState) {
        session.context.state = result.newState;
      }

      this.sessions.set(sessionId, session);

      return {
        message: assistantMessage,
        session: this.sanitizeSession(session),
        package: result.package || null
      };

    } catch (error) {
      console.error('AI处理失败:', error);
      
      // 使用备用回复
      const fallbackResponse = await this.getFallbackResponse(session, message);
      
      session.messages.push({
        id: uuidv4(),
        role: 'assistant',
        content: fallbackResponse.text,
        timestamp: new Date()
      });
      this.sessions.set(sessionId, session);

      return {
        message: session.messages[session.messages.length - 1],
        session: this.sanitizeSession(session),
        package: fallbackResponse.package || null
      };
    }
  }

  /**
   * 调用DeepSeek AI进行对话理解和意图识别
   */
  async callDeepSeekForDialogue(session, userMessage) {
    // 获取实时数据
    const [products, salesInsights] = await Promise.all([
      Product.findAll(),
      salesAnalysisService.getAIInsights()
    ]);

    const systemPrompt = this.buildSystemPrompt(session, products, salesInsights);
    
    // 构建对话历史（最多保留最近10轮）
    const recentMessages = session.messages.slice(-20);
    const dialogueHistory = recentMessages.map(m => ({
      role: m.role,
      content: m.content
    }));

    const messages = [
      { role: 'system', content: systemPrompt },
      ...dialogueHistory,
      { role: 'user', content: userMessage }
    ];

    const response = await this.client.post('/chat/completions', {
      model: this.model,
      messages: messages,
      temperature: 0.7,
      max_tokens: 2000,
      response_format: { type: 'json_object' }
    });

    const result = JSON.parse(response.data.choices[0].message.content);
    console.log('DeepSeek AI理解结果:', result);
    
    return result;
  }

  /**
   * 构建系统Prompt - 包含真实的销售数据和产品数据
   */
  buildSystemPrompt(session, products, salesInsights) {
    const { constraints, generatedPackages, state } = session.context;
    
    // 构建热销产品信息
    let hotProductsInfo = '';
    if (salesInsights.hotProducts && salesInsights.hotProducts.length > 0) {
      hotProductsInfo = '\n## 📊 热销产品数据（真实销售数据）\n';
      salesInsights.hotProducts.slice(0, 10).forEach((p, i) => {
        hotProductsInfo += `${i + 1}. ${p.productName}: 销量${p.totalQuantity}份, 收入¥${p.totalRevenue.toFixed(0)}, 均价¥${p.avgPrice.toFixed(1)}\n`;
      });
    }

    // 构建时段分析信息
    let timeSlotInfo = '';
    if (salesInsights.timeSlots) {
      const ts = salesInsights.timeSlots;
      timeSlotInfo = '\n## ⏰ 时段销售数据\n';
      timeSlotInfo += `- 早餐(06-10点): ${ts.breakfast.count}单, ¥${ts.breakfast.revenue.toFixed(0)}\n`;
      timeSlotInfo += `- 午餐(11-14点): ${ts.lunch.count}单, ¥${ts.lunch.revenue.toFixed(0)}\n`;
      timeSlotInfo += `- 下午茶(15-17点): ${ts.afternoon.count}单, ¥${ts.afternoon.revenue.toFixed(0)}\n`;
      timeSlotInfo += `- 晚餐(18-21点): ${ts.dinner.count}单, ¥${ts.dinner.revenue.toFixed(0)}\n`;
      timeSlotInfo += `- 夜宵(22-02点): ${ts.supper.count}单, ¥${ts.supper.revenue.toFixed(0)}\n`;
      timeSlotInfo += `💡 高峰时段: ${salesInsights.summary?.peakTimeSlot || '午餐'}\n`;
    }

    // 构建价格带信息
    let priceRangeInfo = '';
    if (salesInsights.priceRanges && salesInsights.priceRanges.length > 0) {
      priceRangeInfo = '\n## 💰 价格带分析\n';
      salesInsights.priceRanges.forEach(p => {
        priceRangeInfo += `- ${p.price_range}: ${p.order_count}单, 收入¥${Number(p.total_revenue || 0).toFixed(0)}\n`;
      });
      priceRangeInfo += `💡 最佳价格带: ${salesInsights.summary?.bestPriceRange || '20-30元'}\n`;
    }

    // 构建产品清单
    let productListInfo = '\n## 📦 可用产品清单\n';
    const chineseBurgers = products.filter(p => p.name.includes('汉堡') || p.category === '汉堡');
    const snacks = products.filter(p => ['薯条', '鸡米花', '洋葱圈', '鸡块', '烤翅'].some(k => p.name.includes(k)));
    const drinks = products.filter(p => ['可乐', '雪碧', '美年达', '柠檬茶', '豆浆', '奶茶'].some(k => p.name.includes(k)));
    
    if (chineseBurgers.length > 0) {
      productListInfo += '\n【🍔 中国汉堡系列】\n';
      chineseBurgers.slice(0, 10).forEach(p => {
        productListInfo += `- ${p.name}: 成本¥${p.unitCost}${p.category ? ` [${p.category}]` : ''}\n`;
      });
    }
    if (snacks.length > 0) {
      productListInfo += '\n【🍟 小食系列】\n';
      snacks.slice(0, 8).forEach(p => {
        productListInfo += `- ${p.name}: 成本¥${p.unitCost}\n`;
      });
    }
    if (drinks.length > 0) {
      productListInfo += '\n【🥤 饮品系列】\n';
      drinks.slice(0, 8).forEach(p => {
        productListInfo += `- ${p.name}: 成本¥${p.unitCost}\n`;
      });
    }

    return `你是不老基中国汉堡品牌的AI套餐助手，你经验非常丰富且很会营销,还会给套餐创意命名.帮用户生成套餐方案。

【参考数据】
${hotProductsInfo}
${timeSlotInfo}
${priceRangeInfo}
${productListInfo}

【当前状态】
- 阶段: ${state}
- 已收集: ${JSON.stringify(constraints)}

【操作类型】
- query_sales_data: 查询销售数据
- generate_package: 生成套餐
- refine_package: 调整套餐
- save_package: 保存套餐
- chat: 普通对话

【提取信息】
从用户话中提取: 人数、价格、客群、风格、特殊要求

【回复格式】JSON格式:
{
  "intent": "操作类型",
  "reply": "自然简洁的回复,口语化,像朋友聊天",
  "queryType": "查询类型(可选)",
  "extractedConstraints": {"servings": null, "targetPrice": null, "targetAudience": null, "stylePreference": null, "userPrompt": ""},
  "suggestedActions": [{"type": "action", "label": "按钮文字"}],
  "needMoreInfo": false,
  "missingInfo": []
}

【要求】
1. 回复要简洁自然,不要长篇大论
2. 基于真实数据回答,但不要说教
3. 像朋友聊天一样,轻松随意
4. 不要分1.2.3.点,直接说重点
5. 搭配理由控制在3-4句话内`;
  }

  /**
   * 处理销售数据查询
   */
  async handleSalesDataQuery(queryType, session) {
    try {
      let response = '';
      let actions = [];

      switch (queryType) {
        case 'hot_products':
          const hotProducts = await salesAnalysisService.getHotProducts(5);
          response = '📊 **热销产品TOP5**：\n\n';
          hotProducts.forEach((p, i) => {
            response += `${i + 1}. **${p.productName}** - 销量${p.totalQuantity}份，收入¥${p.totalRevenue.toFixed(0)}\n`;
          });
          actions = [{ type: 'generate', label: '基于热销生成套餐' }];
          break;

        case 'time_slot':
          const timeSlotAnalysis = await salesAnalysisService.getTimeSlotAnalysis();
          const slots = timeSlotAnalysis.timeSlots;
          response = '⏰ **时段销售分析**：\n\n';
          response += `- 早餐(06-10点): ${slots.breakfast.count}单\n`;
          response += `- 午餐(11-14点): ${slots.lunch.count}单\n`;
          response += `- 下午茶(15-17点): ${slots.afternoon.count}单\n`;
          response += `- 晚餐(18-21点): ${slots.dinner.count}单\n`;
          response += `- 夜宵(22-02点): ${slots.supper.count}单\n\n`;
          response += `💡 高峰时段是**${timeSlotAnalysis.summary.peakTimeSlot}**`;
          break;

        case 'price_range':
          const insights = await salesAnalysisService.getAIInsights();
          response = '💰 **价格带分析**：\n\n';
          if (insights.priceRanges) {
            insights.priceRanges.forEach(p => {
              response += `- ${p.price_range}: ${p.order_count}单\n`;
            });
          }
          response += `\n💡 最佳价格带是**${insights.summary?.bestPriceRange || '20-30元'}**`;
          break;

        default:
          const overview = await salesAnalysisService.getAIInsights();
          response = '📈 **销售数据概览**：\n\n';
          if (overview.hotProducts?.length > 0) {
            response += '🔥 热销产品：' + overview.hotProducts.slice(0, 3).map(p => p.productName).join('、') + '\n';
          }
          response += `⏰ 高峰时段：${overview.summary?.peakTimeSlot || '午餐'}\n`;
          response += `💰 最佳价格带：${overview.summary?.bestPriceRange || '20-30元'}\n`;
          actions = [{ type: 'generate', label: '生成套餐方案' }];
      }

      return {
        text: response,
        newState: 'idle',
        actions
      };
    } catch (error) {
      console.error('查询销售数据失败:', error);
      return {
        text: '抱歉，查询数据时出错了。请稍后再试。',
        newState: 'idle'
      };
    }
  }

  /**
   * 处理生成套餐
   */
  async handleGeneratePackage(session, aiResponse) {
    const { constraints } = session.context;

    // 检查是否还有缺失的必要信息
    const missingInfo = [];
    if (!constraints.servings && !aiResponse.extractedConstraints?.servings) {
      missingInfo.push('人数（单人/双人/三人/四人）');
    }

    if (missingInfo.length > 0) {
      return {
        text: `好的，我来帮你设计套餐！不过我还需要了解一些信息：\n\n${missingInfo.map((info, i) => `${i + 1}. ${info}`).join('\n')}\n\n请告诉我这些信息，我就能为你生成合适的方案了。`,
        newState: 'collecting'
      };
    }

    // 信息齐全，生成套餐
    return await this.generatePackageWithAI(session);
  }

  /**
   * 使用AI生成套餐
   */
  async generatePackageWithAI(session) {
    try {
      // 获取必要数据
      const [products, salesInsights] = await Promise.all([
        Product.findAll(),
        salesAnalysisService.getAIInsights()
      ]);

      // 构建上下文
      const context = {
        products: products.map(p => ({
          id: p.id,
          name: p.name,
          unitCost: p.unitCost,
          category: p.category
        })),
        constraints: session.context.constraints,
        aiConfig: session.context.constraints.aiConfig,
        salesInsights
      };

      // 调用DeepSeek生成套餐
      const result = await deepseekService.generatePackageRecommendation(context);

      // 保存到会话
      const packageResult = {
        ...result,
        generatedAt: new Date(),
        sessionConstraints: { ...session.context.constraints }
      };
      session.context.generatedPackages.push(packageResult);

      // 构建简洁的回复
      let response = `**${result.packageName}**\n\n`;
      response += `${result.description}\n\n`;
      response += `套餐内容：`;
      result.products.forEach(p => {
        response += `${p.productName}×${p.quantity}、`;
      });
      response = response.slice(0, -1) + '\n\n';
      response += `成本¥${result.totalCost.toFixed(2)}，建议售价¥${result.suggestedPrice.toFixed(2)}，毛利率${result.profitRate.toFixed(1)}%\n\n`;
      response += `💡 ${result.reasoning}\n\n`;
      response += `怎么样？要保存、调整还是重新生成？`;

      return {
        text: response,
        package: packageResult,
        newState: 'completed',
        actions: [
          { type: 'save', label: '保存套餐' },
          { type: 'refine', label: '调整方案' },
          { type: 'regenerate', label: '重新生成' }
        ]
      };
    } catch (error) {
      console.error('生成套餐失败:', error);
      return {
        text: '抱歉，生成套餐时出错了。请稍后再试，或者调整一下需求。',
        newState: 'idle'
      };
    }
  }

  /**
   * 处理细化套餐
   */
  async handleRefinePackage(session, message, aiResponse) {
    const lastPackage = session.context.generatedPackages[session.context.generatedPackages.length - 1];
    
    if (!lastPackage) {
      return {
        text: '还没有生成套餐呢！让我先为你生成一个基础方案吧。',
        newState: 'collecting'
      };
    }

    // 根据用户反馈调整配置
    if (aiResponse.extractedConstraints) {
      if (message.includes('贵') || message.includes('便宜') || message.includes('价格')) {
        // 价格相关调整
        session.context.constraints.aiConfig.priceStrategy = 
          message.includes('贵') || message.includes('高') ? 'aggressive' : 'conservative';
      }
      
      // 合并其他约束
      Object.assign(session.context.constraints, aiResponse.extractedConstraints);
    }

    // 添加用户反馈到提示词
    session.context.constraints.userPrompt += `；用户反馈：${message}`;

    return await this.generatePackageWithAI(session);
  }

  /**
   * 处理保存套餐
   */
  handleSavePackage(session) {
    const lastPackage = session.context.generatedPackages[session.context.generatedPackages.length - 1];
    
    if (!lastPackage) {
      return {
        text: '还没有生成套餐呢！让我先为你生成一个方案。',
        newState: 'idle'
      };
    }

    session.context.selectedPackage = lastPackage;

    return {
      text: `✅ 已选中套餐：**${lastPackage.packageName}**\n\n你可以点击"保存到抖音套餐"将其添加到抖音套餐管理，或者继续对话调整方案。`,
      newState: 'completed',
      package: lastPackage,
      actions: [
        { type: 'saveToDouyin', label: '保存到抖音套餐' },
        { type: 'generateAnother', label: '生成其他方案' }
      ]
    };
  }

  /**
   * 备用回复（当AI调用失败时）
   */
  async getFallbackResponse(session, message) {
    const lowerMsg = message.toLowerCase();
    
    if (/你好|您好|嗨|hello|hi/.test(lowerMsg)) {
      return {
        text: '你好！我是AI套餐助手🤖\n\n我可以帮你：\n1. 📊 查询销售数据（热销产品、时段分析等）\n2. 🎯 生成智能套餐方案\n3. 💡 分析市场趋势\n\n请告诉我你的需求！'
      };
    }

    if (/销量|销售|卖得好|热销|数据/.test(lowerMsg)) {
      return this.handleSalesDataQuery('overview', session);
    }

    if (/套餐|生成|创建|设计/.test(lowerMsg)) {
      return this.handleGeneratePackage(session, {});
    }

    return {
      text: '抱歉，我没有完全理解。你可以说：\n- "帮我生成一个双人餐"\n- "最近什么卖得最好"\n- "20元左右的套餐"'
    };
  }

  /**
   * 更新约束条件
   */
  updateConstraints(session, extracted) {
    const { constraints } = session.context;
    
    if (extracted.servings) constraints.servings = extracted.servings;
    if (extracted.targetPrice) constraints.aiConfig.targetPrice = extracted.targetPrice;
    if (extracted.targetAudience) constraints.aiConfig.targetAudience = extracted.targetAudience;
    if (extracted.stylePreference) constraints.aiConfig.stylePreference = extracted.stylePreference;
    if (extracted.userPrompt) constraints.userPrompt = extracted.userPrompt;
  }

  getDefaultAIConfig() {
    return {
      creativity: 7,
      priceStrategy: 'balanced',
      focusOn: 'balance',
      stylePreference: 'trendy',
      targetAudience: 'general',
      considerTimeSlot: false,
      deepAnalysis: true,
      learningDepth: 10
    };
  }

  sanitizeSession(session) {
    return {
      id: session.id,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      messageCount: session.messages.length,
      context: {
        constraints: session.context.constraints,
        state: session.context.state,
        generatedPackagesCount: session.context.generatedPackages.length
      }
    };
  }

  clearSession(sessionId) {
    const session = this.getSession(sessionId);
    if (session) {
      session.messages = [];
      session.context.generatedPackages = [];
      session.context.state = 'idle';
      session.context.constraints = {
        servings: null,
        minProfitRate: 30,
        userPrompt: '',
        aiConfig: this.getDefaultAIConfig()
      };
      this.sessions.set(sessionId, session);
    }
    return session;
  }

  deleteSession(sessionId) {
    return this.sessions.del(sessionId);
  }

  getStats() {
    return {
      activeSessions: this.sessions.keys().length,
      keys: this.sessions.keys()
    };
  }
}

module.exports = new ChatAIService();
