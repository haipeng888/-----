const axios = require('axios');
const NodeCache = require('node-cache');
const BrandKnowledge = require('../config/brandKnowledge');

/**
 * DeepSeek AI服务类
 * 用于生成智能套餐搭配建议
 * 注入不老基中国汉堡品牌知识
 */
class DeepseekService {
  constructor() {
    this.apiKey = process.env.DEEPSEEK_API_KEY;
    this.baseURL = 'https://api.deepseek.com/v1';
    this.model = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
    
    // 结果缓存（5分钟）
    this.cache = new NodeCache({ stdTTL: 300 });
    
    // 创建axios实例
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 120000 // 120秒超时，生成套餐需要较长时间
    });

    // 检查API KEY配置
    if (!this.apiKey || this.apiKey === 'your_api_key_here') {
      console.warn('警告: 未配置DEEPSEEK_API_KEY，AI功能将不可用');
    }
  }

  /**
   * 生成套餐搭配建议
   * @param {Object} context - 上下文数据
   * @param {Array} context.materials - 可用原料列表
   * @param {Array} context.products - 现有产品列表
   * @param {Object} context.constraints - 约束条件
   * @returns {Promise<Object>} AI生成的套餐方案
   */
  async generatePackageRecommendation(context) {
    // 检查API KEY
    if (!this.apiKey || this.apiKey === 'your_api_key_here') {
      throw new Error('DeepSeek API KEY未配置，请先配置API KEY');
    }

    // 缓存已禁用，每次重新生成
    // const cacheKey = this.generateCacheKey(context);
    // const cached = this.cache.get(cacheKey);
    // if (cached) {
    //   console.log('返回缓存的AI推荐结果');
    //   return cached;
    // }

    // 获取AI配置
    const aiConfig = context.constraints?.aiConfig || {};
    
    const messages = [
      { role: 'system', content: this.getSystemPrompt(aiConfig) },
      { role: 'user', content: this.buildUserPrompt(context) }
    ];

    try {
      console.log('调用DeepSeek API生成套餐建议...');
      const startTime = Date.now();
      
      // 根据创意程度调整temperature (0.3-1.2)
      const creativity = aiConfig.creativity || 7;
      const temperature = Math.min(1.2, 0.3 + (creativity / 10) * 0.9);
      
      console.log(`AI配置 - 创意程度: ${creativity}, Temperature: ${temperature.toFixed(2)}`);
      
      const response = await this.client.post('/chat/completions', {
        model: this.model,
        messages: messages,
        temperature: temperature,  // 根据创意程度动态调整
        max_tokens: 8000,
        response_format: { type: 'json_object' }
      });

      const duration = Date.now() - startTime;
      console.log(`DeepSeek API调用成功，耗时: ${duration}ms`);

      const result = JSON.parse(response.data.choices[0].message.content);
      
      console.log('AI返回的原始数据:', JSON.stringify(result, null, 2));
      
      // 验证结果格式
      this.validateResult(result);
      
      // 转换数字类型（AI可能返回字符串）
      const normalizedResult = {
        ...result,
        totalCost: parseFloat(result.totalCost) || 0,
        suggestedPrice: parseFloat(result.suggestedPrice) || 0,
        profitRate: parseFloat(result.profitRate) || 0,
        products: result.products.map(p => ({
          ...p,
          unitCost: parseFloat(p.unitCost) || 0,
          quantity: parseInt(p.quantity) || 1
        }))
      };
      
      console.log('转换后的数据:', JSON.stringify(normalizedResult, null, 2));
      
      // 缓存已禁用
      // this.cache.set(cacheKey, normalizedResult);
      
      return normalizedResult;
    } catch (error) {
      console.error('DeepSeek API调用失败:', error.message);
      
      if (error.response) {
        // API返回错误
        const status = error.response.status;
        const message = error.response.data?.error?.message || '未知错误';
        
        if (status === 401) {
          throw new Error('API KEY无效，请检查配置');
        } else if (status === 429) {
          throw new Error('API调用次数超限，请稍后再试');
        } else {
          throw new Error(`AI服务错误: ${message}`);
        }
      } else if (error.code === 'ECONNABORTED') {
        throw new Error('AI服务响应超时，请稍后重试');
      } else {
        throw new Error('AI服务暂时不可用，请稍后重试');
      }
    }
  }

  /**
   * 构建系统Prompt
   * @param {Object} aiConfig - AI配置参数
   */
  getSystemPrompt(aiConfig = {}) {
    const {
      creativity = 7,
      priceStrategy = 'balanced',
      focusOn = 'balance',
      stylePreference = 'trendy',
      targetAudience = 'general',
      deepAnalysis = true
    } = aiConfig;

    // 根据创意程度调整风格
    const creativityLevel = creativity >= 8 ? '高度创新' : creativity >= 5 ? '适度创新' : '保守稳健';
    
    // 根据定价策略调整
    const priceStrategyMap = {
      aggressive: '激进定价：以低价吸引客流，追求销量，毛利率可适当降低',
      balanced: '平衡定价：兼顾利润和市场竞争力，找到最佳平衡点',
      conservative: '保守定价：确保高利润率，面向品质敏感型客户'
    };

    // 根据优化目标调整
    const focusMap = {
      profit: '利润优先：最大化毛利率，选择高利润产品组合',
      sales: '销量优先：提升套餐吸引力，选择受欢迎的产品组合',
      balance: '平衡发展：利润与销量兼顾，追求综合最优'
    };

    // 根据风格偏好调整
    const styleMap = {
      classic: '经典风格：传统搭配，稳妥可靠，大众接受度高',
      trendy: '潮流风格：新颖创意，吸引眼球，适合年轻客群',
      value: '超值风格：量大实惠，性价比高，强调物超所值',
      premium: '高端风格：品质优先，精致体验，面向高端客群'
    };

    // 根据目标客群调整
    const audienceMap = {
      students: '学生群体：价格敏感，追求性价比，喜欢新潮有趣的组合',
      office: '上班族：注重效率，品质要求，适合快捷营养的搭配',
      family: '家庭客群：多人分享，营养均衡，适合大份量组合',
      couples: '情侣约会：氛围感重要，精致搭配，适合浪漫主题',
      general: '大众通用：普适性，广泛接受，适合各类人群'
    };

    // 获取品牌知识
    const brandKnowledge = BrandKnowledge.generateKnowledgePrompt();

    let prompt = `你是一位经验丰富且富有创意的中国汉堡套餐搭配专家，擅长活动运营策划，特别精通不老基中国汉堡品牌的产品特性和市场定位。

${brandKnowledge}

## 当前配置策略
**创意程度**：${creativityLevel}（${creativity}/10）
**定价策略**：${priceStrategyMap[priceStrategy]}
**优化目标**：${focusMap[focusOn]}
**套餐风格**：${styleMap[stylePreference]}
**目标客群**：${audienceMap[targetAudience]}

## 核心设计原则
1. **品牌一致性**：所有设计必须符合不老基"中国汉堡，东方味道"的品牌定位
2. **突出核心卖点**：必须体现"手擀现烤堡胚"和"中式风味"两大核心特色
3. **风格一致性**：所有设计必须符合【${styleMap[stylePreference]}】的定位
4. **客群针对性**：深入理解【${audienceMap[targetAudience]}】的需求和偏好
5. **定价策略执行**：严格遵循【${priceStrategyMap[priceStrategy]}】的定价逻辑
6. **优化目标导向**：以【${focusMap[focusOn]}】为核心优化目标
7. **创意水平控制**：在【${creativityLevel}】的框架下进行创新

## 你可以运用的策略
${deepAnalysis ? '- **深度分析**：结合历史成功案例，分析产品搭配规律和市场趋势' : '- **基础分析**：基于产品特性进行合理搭配'}
- **场景化设计**：根据时段、场合设计主题套餐（如"能量早餐"、"深夜食堂"、"约会套餐"）
- **心理学定价**：运用尾数定价、锚定效应等策略
- **组合优化**：考虑产品互补性、饱腹感、口感搭配，参考品牌搭配黄金法则
- **差异化定位**：与现有套餐形成差异化，避免同质化
- **品牌特色强化**：在套餐名称和描述中突出"手擀现烤"、"中式汉堡"等关键词

## 硬性约束（不可违反）
- 毛利率必须达到用户要求的最低标准
- 只能从提供的产品清单中选择
- 产品数量要符合套餐人数定位
- 套餐必须体现不老基中国汉堡的品牌特色

## 输出要求
必须返回以下JSON结构：
{
  "packageName": "有吸引力的套餐名称（突出不老基品牌特色，符合风格定位）",
  "description": "套餐亮点描述（必须体现手擀现烤堡胚特色、中式风味、目标客群、适用场景）",
  "products": [
    {
      "productId": "产品ID",
      "productName": "产品名称",
      "quantity": 数量,
      "unitCost": 单位成本
    }
  ],
  "totalCost": 总成本,
  "suggestedPrice": "建议售价（符合定价策略和品牌价格区间）",
  "profitRate": "毛利率（必须达标）",
  "reasoning": "详细搭配理由（说明为什么这样搭配符合目标客群、风格定位和品牌特色）",
  "targeting": "目标客群分析（结合品牌目标市场）",
  "pricingStrategy": "定价策略说明（参考品牌价格区间）",
  "brandHighlights": "品牌特色突出点（如何体现不老基中国汉堡特色）"
}`;

    return prompt;
  }

  /**
   * 构建用户Prompt
   */
  buildUserPrompt(context) {
    const { products, existingPackages, aiLibraryPackages, constraints, aiConfig = {}, salesInsights } = context;
    
    // 获取所有产品（不限制数量）
    const allProducts = products || [];
    const allPackages = existingPackages || [];
    const aiPackages = aiLibraryPackages || [];
    
    // AI配置参数
    const {
      creativity = 7,
      priceStrategy = 'balanced',
      focusOn = 'balance',
      considerTimeSlot = false,
      targetTimeSlot,
      deepAnalysis = true,
      learningDepth = 10,
      stylePreference = 'trendy',
      targetAudience = 'general'
    } = aiConfig;
    
    let prompt = '';
    
    // 0. 真实销售数据洞察（最高优先级 - 市场验证）
    if (salesInsights) {
      prompt += `【📊 真实销售数据洞察 - 市场验证（最高优先级参考）】\n`;
      prompt += `以下是近2个月的真实销售数据，请认真学习这些成功规律：\n`;
      
      if (salesInsights.hotProducts && salesInsights.hotProducts.length > 0) {
        prompt += `\n🔥 热销产品TOP10（学习成功规律）：\n`;
        prompt += salesInsights.hotProducts.slice(0, 10).map((p, i) => 
          `${i + 1}. ${p.productName}: 销量${p.totalQuantity}份, 收入¥${p.totalRevenue.toFixed(0)}, 均价¥${p.avgPrice.toFixed(1)}`
        ).join('\n');
        prompt += '\n💡 这些是市场验证过的成功产品，学习其命名风格、定价策略、搭配组合\n';
      }
      
      if (salesInsights.timeSlots) {
        const ts = salesInsights.timeSlots;
        prompt += `\n⏰ 时段销售分析（指导时段套餐设计）：\n`;
        prompt += `- 早餐(06-10点): ${ts.breakfast.count}单, ¥${ts.breakfast.revenue.toFixed(0)}\n`;
        prompt += `- 午餐(11-14点): ${ts.lunch.count}单, ¥${ts.lunch.revenue.toFixed(0)}\n`;
        prompt += `- 下午茶(15-17点): ${ts.afternoon.count}单, ¥${ts.afternoon.revenue.toFixed(0)}\n`;
        prompt += `- 晚餐(18-21点): ${ts.dinner.count}单, ¥${ts.dinner.revenue.toFixed(0)}\n`;
        prompt += `- 夜宵(22-02点): ${ts.supper.count}单, ¥${ts.supper.revenue.toFixed(0)}\n`;
        prompt += `💡 高峰时段是${salesInsights.summary?.peakTimeSlot || '午餐'}，设计套餐时要重点考虑这个时段的需求\n`;
      }
      
      if (salesInsights.priceRanges && salesInsights.priceRanges.length > 0) {
        prompt += `\n💰 价格带分析（定价参考）：\n`;
        prompt += salesInsights.priceRanges.map(p => 
          `- ${p.price_range}: ${p.order_count}单, ¥${Number(p.total_revenue || 0).toFixed(0)}`
        ).join('\n');
        prompt += `\n💡 最佳价格带是${salesInsights.summary?.bestPriceRange || '20-30元'}，定价时参考这个区间\n`;
      }
      
      if (salesInsights.channels && salesInsights.channels.length > 0) {
        prompt += `\n📱 成交渠道分析：\n`;
        prompt += salesInsights.channels.slice(0, 5).map(c => 
          `- ${c.channel}: ${c.orderCount}单, ¥${c.totalRevenue.toFixed(0)}`
        ).join('\n');
        prompt += `\n💡 主要流量来源是${salesInsights.summary?.mainChannel || '搜索'}，套餐命名要考虑搜索优化\n`;
      }
      
      if (salesInsights.refunds && salesInsights.refunds.length > 0) {
        prompt += `\n⚠️ 高退款产品（避免踩坑）：\n`;
        prompt += salesInsights.refunds.slice(0, 5).map(r => 
          `- ${r.productName}: 退款率${r.refundRate}`
        ).join('\n');
        prompt += '\n💡 这些产品可能存在问题，设计类似套餐时要注意\n';
      }
      
      prompt += '\n';
    }
    
    // 1. AI成功案例（深度学习）- 优先展示
    const learningCount = Math.min(learningDepth, aiPackages.length);
    if (aiPackages.length > 0 && learningCount > 0) {
      prompt += `【🎯 AI成功案例 - 深度学习参考】（共${learningCount}个热门方案，按评分和使用次数排序）：\n`;
      prompt += aiPackages.slice(0, learningCount).map((pkg, index) => {
        let line = `${index + 1}. ${pkg.name}`;
        if (pkg.usageCount > 0) line += ` [被使用${pkg.usageCount}次]`;
        if (pkg.rating > 0) line += ` [评分${pkg.rating}星]`;
        line += `\n   售价${pkg.suggestedPrice}元, 成本${pkg.totalCost}元, 毛利${pkg.profitRate}%`;
        if (pkg.products && pkg.products.length > 0) {
          line += `\n   搭配：${pkg.products.join('+')}`;
        }
        if (pkg.tags && pkg.tags.length > 0) {
          line += `\n   标签：${pkg.tags.join(', ')}`;
        }
        return line;
      }).join('\n\n');
      
      if (deepAnalysis) {
        prompt += '\n\n💡 深度分析要求：请深度学习以上成功案例的以下维度：\n';
        prompt += '1. **命名规律**：分析成功案例的命名模式（用词、结构、情感色彩）\n';
        prompt += '2. **搭配逻辑**：找出经常一起出现的产品组合，分析其互补性\n';
        prompt += '3. **定价策略**：研究成功案例的价格带分布和定价心理\n';
        prompt += '4. **客群匹配**：分析不同标签对应的客群需求和偏好\n';
        prompt += '5. **创新方向**：在成功案例基础上，思考如何差异化创新\n\n';
      } else {
        prompt += '\n\n💡 请参考以上成功案例的搭配思路和命名风格。\n\n';
      }
    }
    
    // 2. 现有抖音套餐（辅助参考）
    if (allPackages.length > 0) {
      prompt += `【📋 现有抖音套餐参考】（共${allPackages.length}个，用于避免重复）：\n`;
      prompt += allPackages.slice(0, 10).map((pkg, index) => 
        `${index + 1}. ${pkg.name}: 售价${pkg.salePrice}元, 包含${pkg.productCount}个产品 (${pkg.products.join('+')})`
      ).join('\n');
      prompt += '\n\n⚠️ 注意：请设计差异化套餐，避免与以上现有套餐雷同。\n\n';
    }
    
    // 3. 所有可用产品（按不老基产品体系分类）
    prompt += `【📦 可用产品清单】（共${allProducts.length}种，按不老基产品体系分类）：\n`;
    
    // 识别中国汉堡类产品
    const chineseBurgers = allProducts.filter(p => 
      p.name.includes('汉堡') || p.name.includes('中国汉堡') || p.category === '汉堡'
    );
    
    // 识别小食类产品
    const snacks = allProducts.filter(p => 
      ['薯条', '鸡米花', '洋葱圈', '鸡块', '烤翅', '小食'].some(keyword => 
        p.name.includes(keyword) || p.category === '小食'
      )
    );
    
    // 识别饮品类产品
    const drinks = allProducts.filter(p => 
      ['可乐', '雪碧', '美年达', '柠檬茶', '豆浆', '奶茶', '果汁', '饮品'].some(keyword => 
        p.name.includes(keyword) || p.category === '饮品'
      )
    );
    
    // 识别甜品类产品
    const desserts = allProducts.filter(p => 
      ['蛋挞', '南瓜饼', '红豆派', '甜品', '甜点'].some(keyword => 
        p.name.includes(keyword) || p.category === '甜品'
      )
    );
    
    // 其他产品
    const others = allProducts.filter(p => 
      !chineseBurgers.includes(p) && 
      !snacks.includes(p) && 
      !drinks.includes(p) && 
      !desserts.includes(p)
    );
    
    // 按不老基产品体系展示
    if (chineseBurgers.length > 0) {
      prompt += `\n【🍔 中国汉堡系列 - 核心产品（手擀现烤堡胚）】\n`;
      prompt += chineseBurgers.map(p => `- ${p.name}: 成本${p.unitCost}元${p.category ? ` [${p.category}]` : ''}`).join('\n');
      prompt += '\n💡 中国汉堡是不老基的核心产品，堡胚采用中式手擀面饼工艺，现烤制作，外酥内软\n';
    }
    
    if (snacks.length > 0) {
      prompt += `\n【🍟 小食系列 - 配套产品】\n`;
      prompt += snacks.map(p => `- ${p.name}: 成本${p.unitCost}元`).join('\n');
      prompt += '\n💡 小食与汉堡搭配要考虑口味互补和解腻功能\n';
    }
    
    if (drinks.length > 0) {
      prompt += `\n【🥤 饮品系列 - 解腻搭配】\n`;
      prompt += drinks.map(p => `- ${p.name}: 成本${p.unitCost}元`).join('\n');
      prompt += '\n💡 饮品推荐：辣味汉堡配冰饮（可乐/柠檬茶），早餐配豆浆\n';
    }
    
    if (desserts.length > 0) {
      prompt += `\n【🍰 甜品系列 - 餐后甜点】\n`;
      prompt += desserts.map(p => `- ${p.name}: 成本${p.unitCost}元`).join('\n');
      prompt += '\n💡 甜品可作为套餐升级选项或下午茶主推\n';
    }
    
    if (others.length > 0) {
      prompt += `\n【📋 其他产品】\n`;
      prompt += others.map(p => `- ${p.name}: 成本${p.unitCost}元${p.category ? ` [${p.category}]` : ''}`).join('\n');
    }
    
    // 添加品牌搭配黄金法则提示
    prompt += `\n\n【💎 不老基套餐搭配黄金法则】\n`;
    const formulas = BrandKnowledge.pairingPrinciples.classicFormulas;
    formulas.forEach(f => {
      prompt += `- ${f.name}：${f.composition}（${f.target}）\n`;
    });
    
    // 4. 用户指令（核心输入）
    prompt += `\n\n【🎯 用户指令】：\n`;
    if (constraints.userPrompt && constraints.userPrompt.trim()) {
      prompt += `${constraints.userPrompt}\n\n`;
    } else {
      prompt += `请根据以上产品清单和成功案例，设计一个适合${constraints.servings}人份的套餐组合。\n\n`;
    }
    
    // 5. 硬性约束
    prompt += `【⚠️ 硬性要求】：\n`;
    prompt += `- 套餐人数：${constraints.servings || 1}人\n`;
    prompt += `- 最低毛利率：必须达到${constraints.minProfitRate}%\n`;
    prompt += `- 产品选择：必须从【可用产品清单】中选择\n`;
    
    // 6. 时段要求（使用品牌知识库）
    if (considerTimeSlot && targetTimeSlot) {
      const brandTimeSlot = BrandKnowledge.getTimeSlotSuggestion(targetTimeSlot);
      if (brandTimeSlot) {
        prompt += `\n【🕐 时段要求 - ${brandTimeSlot.theme}】\n`;
        prompt += `推荐搭配：${brandTimeSlot.suitable.join('、')}\n`;
        prompt += `避免搭配：${brandTimeSlot.unsuitable.join('、')}\n`;
        prompt += `💡 参考不老基时段搭配建议设计套餐\n`;
      }
    }
    
    // 7. 定价策略指导
    prompt += `\n【💰 定价策略 - ${priceStrategy === 'aggressive' ? '激进定价' : priceStrategy === 'conservative' ? '保守定价' : '平衡定价'}】：\n`;
    if (priceStrategy === 'aggressive') {
      prompt += `- 采用渗透定价策略，以较低价格吸引客流\n`;
      prompt += `- 售价建议控制在成本价的1.3-1.5倍\n`;
      prompt += `- 强调性价比和超值感\n`;
    } else if (priceStrategy === 'conservative') {
      prompt += `- 采用撇脂定价策略，确保高利润率\n`;
      prompt += `- 售价建议控制在成本价的1.8-2.5倍\n`;
      prompt += `- 强调品质和独特价值\n`;
    } else {
      prompt += `- 采用竞争定价策略，参考市场平均水平\n`;
      prompt += `- 售价建议控制在成本价的1.5-1.8倍\n`;
      prompt += `- 平衡利润和竞争力\n`;
    }
    prompt += `- 必须确保毛利率达到${constraints.minProfitRate}%以上\n`;
    
    // 8. 优化目标指导
    prompt += `\n【🎯 优化目标 - ${focusOn === 'profit' ? '利润优先' : focusOn === 'sales' ? '销量优先' : '平衡发展'}】：\n`;
    if (focusOn === 'profit') {
      prompt += `- 优先选择高毛利产品组合\n`;
      prompt += `- 定价可以略高，但要提供相应价值感\n`;
      prompt += `- 控制成本，优化产品组合结构\n`;
    } else if (focusOn === 'sales') {
      prompt += `- 优先选择受欢迎、高流量的产品\n`;
      prompt += `- 定价要有吸引力，促进购买决策\n`;
      prompt += `- 注重套餐的吸引力和传播性\n`;
    } else {
      prompt += `- 平衡考虑利润和销量因素\n`;
      prompt += `- 选择既有利润又有市场的产品\n`;
      prompt += `- 追求综合效益最大化\n`;
    }
    
    // 9. 风格定位指导
    prompt += `\n【✨ 风格定位 - ${stylePreference === 'classic' ? '经典风格' : stylePreference === 'trendy' ? '潮流风格' : stylePreference === 'value' ? '超值风格' : '高端风格'}】：\n`;
    if (stylePreference === 'classic') {
      prompt += `- 命名：传统、稳重、有口碑感（如"经典套餐"、"招牌组合"）\n`;
      prompt += `- 搭配：选择经过市场验证的经典组合\n`;
      prompt += `- 调性：可靠、值得信赖\n`;
    } else if (stylePreference === 'trendy') {
      prompt += `- 命名：时尚、有趣、有话题性（如"爆款套餐"、"网红组合"）\n`;
      prompt += `- 搭配：尝试新颖、有创意的组合\n`;
      prompt += `- 调性：年轻、活力、潮流\n`;
    } else if (stylePreference === 'value') {
      prompt += `- 命名：强调实惠、量大（如"超值套餐"、"豪华组合"）\n`;
      prompt += `- 搭配：注重份量感和丰富度\n`;
      prompt += `- 调性：实惠、满足、物超所值\n`;
    } else {
      prompt += `- 命名：精致、品质感（如"尊享套餐"、"精选组合"）\n`;
      prompt += `- 搭配：注重品质和体验感\n`;
      prompt += `- 调性：高端、精致、有格调\n`;
    }
    
    // 10. 客群定位指导
    const audienceGuide = {
      students: '学生群体：价格敏感，喜欢新潮，注重性价比，适合有趣、实惠的组合',
      office: '上班族：时间宝贵，注重效率，追求品质，适合快捷、营养的搭配',
      family: '家庭客群：多人分享，营养均衡，适合大份量、种类丰富的组合',
      couples: '情侣约会：注重氛围，追求精致，适合浪漫、有仪式感的搭配',
      general: '大众通用：普适性强，适合各类人群，选择接受度高的经典搭配'
    };
    prompt += `\n【👥 目标客群 - ${audienceGuide[targetAudience] || audienceGuide.general}】\n`;
    
    // 11. 创意程度指导
    prompt += `\n【💡 创意程度 - ${creativity}/10】：\n`;
    if (creativity <= 3) {
      prompt += `- 采用保守策略，选择经典、稳妥的搭配\n`;
      prompt += `- 参考成功案例的主流模式\n`;
      prompt += `- 避免过于激进的创新\n`;
    } else if (creativity <= 6) {
      prompt += `- 在经典基础上适度创新\n`;
      prompt += `- 可以尝试一些新颖但不冒险的组合\n`;
      prompt += `- 平衡创新和接受度\n`;
    } else if (creativity <= 8) {
      prompt += `- 积极尝试有创意的搭配\n`;
      prompt += `- 可以突破传统，创造惊喜\n`;
      prompt += `- 注重差异化和话题性\n`;
    } else {
      prompt += `- 大胆创新，追求独特和惊喜\n`;
      prompt += `- 可以尝试非常规的产品组合\n`;
      prompt += `- 创造有记忆点的套餐\n`;
    }
    
    // 12. 输出要求
    prompt += `\n【📤 输出要求】：\n`;
    prompt += `请根据以上所有要求，设计一个符合配置策略的套餐方案。\n`;
    prompt += `必须严格按照系统Prompt中的JSON格式返回结果。\n`;
    prompt += `确保毛利率计算准确，产品必须从清单中选择。\n`;
    
    return prompt;
  }

  /**
   * 获取分类中文标签
   */
  getCategoryLabel(category) {
    const labels = {
      'meat': '肉类',
      'vegetable': '蔬菜',
      'seasoning': '调料',
      'packaging': '包装',
      'other': '其他',
      'wrap': '卷类',
      'snack': '小食',
      'drink': '饮品'
    };
    return labels[category] || category;
  }

  /**
   * 生成缓存键
   */
  generateCacheKey(context) {
    // 基于约束条件生成缓存键
    const key = `ai_pkg_${JSON.stringify(context.constraints)}`;
    return require('crypto').createHash('md5').update(key).digest('hex');
  }

  /**
   * 验证AI返回结果
   */
  validateResult(result) {
    const requiredFields = ['packageName', 'products', 'totalCost', 'suggestedPrice', 'profitRate'];
    for (const field of requiredFields) {
      if (!(field in result)) {
        throw new Error(`AI返回结果缺少必需字段: ${field}`);
      }
    }
    
    if (!Array.isArray(result.products) || result.products.length === 0) {
      throw new Error('AI返回的产品列表为空');
    }
  }

  /**
   * 清除缓存
   */
  clearCache() {
    this.cache.flushAll();
    console.log('DeepSeek服务缓存已清除');
  }

  /**
   * 获取缓存统计
   */
  getCacheStats() {
    return {
      keys: this.cache.keys().length,
      hits: this.cache.getStats().hits,
      misses: this.cache.getStats().misses
    };
  }
}

// 导出单例
module.exports = new DeepseekService();
