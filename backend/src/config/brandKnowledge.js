/**
 * 不老基中国汉堡品牌知识库
 * 用于AI套餐搭配时注入品牌特性
 */

const BrandKnowledge = {
  // 品牌基础信息
  brand: {
    name: '不老基中国汉堡',
    nameEn: 'Bulaoji Chinese Burger',
    slogan: '中国汉堡，东方味道',
    positioning: '中式汉堡开创者，融合中国传统面点工艺与西式快餐便捷',
    targetMarket: '18-35岁年轻消费群体，追求新鲜体验和性价比',
    priceRange: '人均10-35元',
    competitors: ['塔斯汀', '华莱士', '肯德基', '麦当劳']
  },

  // 产品体系（根据实际产品库分类）
  productSystem: {
    // 核心产品线 - 中国汉堡
    burger: {
      name: '中国汉堡',
      category: 'burger',
      features: [
        '手擀现烤堡胚：区别于传统汉堡的松软面包，采用中式手擀面饼工艺，现烤制作，外酥内软',
        '中式馅料：超级鸡腿、板烧鸡腿、厚切猪扒等经典口味',
        '现做现烤：强调新鲜出炉，堡胚温热酥脆',
        '大份量：比传统汉堡更厚实，饱腹感强'
      ],
      examples: ['超级鸡腿中国汉堡', '板烧鸡腿中国汉堡', '厚切猪扒中国汉堡'],
      pairing: '套餐核心产品，每人1个即可饱腹'
    },

    // 鸡肉卷
    wrap: {
      name: '鸡肉卷',
      category: 'wrap',
      features: [
        '卷饼形式：方便携带，适合外带',
        '口味多样：南洋风味、香辣口味等',
        '份量适中：比汉堡更轻便'
      ],
      examples: ['南洋鸡肉卷', '老北京鸡肉卷'],
      pairing: '可作为汉堡的替代品，或搭配小食组成轻食套餐'
    },

    // 小食
    snack: {
      name: '小食',
      category: 'snack',
      features: [
        '解馋小食：酥脆可口，适合分享',
        '口味丰富：香辣、原味、奥尔良等多种口味',
        '搭配灵活：可与汉堡、饮品自由组合'
      ],
      examples: ['脆皮童子鸡', '香辣鸡翅', '鸡米花', '粗薯条', '洋葱圈', '鸡块'],
      pairing: '与汉堡搭配增加丰富度，辣味小食配冰饮是经典组合'
    },

    // 饮品
    drink: {
      name: '饮品',
      category: 'drink',
      features: [
        '解腻功能：搭配汉堡和小食，清爽解腻',
        '多样选择：碳酸饮料、茶饮、豆浆等',
        '时段适配：早餐配豆浆，正餐配可乐/柠檬茶'
      ],
      examples: ['可乐', '雪碧', '美年达', '柠檬茶', '豆浆', '奶茶', '果汁'],
      pairing: '辣味套餐配冰饮，早餐配豆浆，下午茶配奶茶/柠檬茶'
    },

    // 套餐（已有组合）
    combo: {
      name: '套餐',
      category: 'combo',
      features: [
        '现成组合：已经搭配好的套餐方案',
        '价格优势：比单点更优惠',
        '方便快捷：无需再思考搭配'
      ],
      pairing: '可作为AI生成套餐的参考'
    }
  },

  // 套餐搭配原则
  pairingPrinciples: {
    // 经典搭配公式（基于实际产品库）
    classicFormulas: [
      {
        name: '单人饱腹套餐',
        composition: '1个中国汉堡 + 1份小食（脆皮童子鸡/鸡米花/薯条） + 1杯饮品（可乐/柠檬茶）',
        target: '上班族午餐、学生正餐',
        priceRange: '19-25元'
      },
      {
        name: '双人分享套餐',
        composition: '2个中国汉堡 + 2份小食（香辣鸡翅+鸡米花） + 2杯饮品',
        target: '朋友聚餐、情侣用餐',
        priceRange: '35-45元'
      },
      {
        name: '轻食卷饼套餐',
        composition: '1个鸡肉卷 + 1份小食 + 1杯饮品',
        target: '下午茶、轻食需求',
        priceRange: '15-20元'
      },
      {
        name: '小食解馋套餐',
        composition: '多份小食（脆皮童子鸡+薯条+洋葱圈） + 饮品',
        target: '下午茶、夜宵、分享',
        priceRange: '15-25元'
      },
      {
        name: '家庭欢聚套餐',
        composition: '3-4个中国汉堡 + 多份小食（脆皮童子鸡+香辣鸡翅+鸡米花） + 多杯饮品',
        target: '家庭用餐、多人分享',
        priceRange: '55-75元'
      }
    ],

    // 搭配技巧（基于实际产品）
    pairingTips: [
      '堡胚现烤是核心卖点，套餐描述要强调"手擀现烤堡胚"',
      '中国汉堡份量足，单人套餐1个汉堡+小食即可饱腹',
      '辣味汉堡/香辣鸡翅配冰饮（可乐/柠檬茶）是经典组合',
      '脆皮童子鸡是招牌小食，适合作为套餐亮点',
      '鸡肉卷比汉堡更轻便，适合下午茶或轻食需求',
      '小食搭配要考虑口感互补（酥脆+软糯）',
      '饮品推荐要有解腻功能，可乐和柠檬茶最受欢迎'
    ],

    // 时段搭配建议（基于实际产品）
    timeSlotSuggestions: {
      breakfast: {
        suitable: ['豆浆', '鸡肉卷（轻食）', '小份量套餐'],
        unsuitable: ['辣味汉堡', '香辣鸡翅', '碳酸饮料'],
        theme: '营养早餐，活力满满'
      },
      lunch: {
        suitable: ['中国汉堡套餐', '可乐', '柠檬茶', '脆皮童子鸡'],
        unsuitable: ['过于油腻的组合', '纯小食套餐'],
        theme: '饱腹午餐，能量补充'
      },
      afternoon: {
        suitable: ['鸡肉卷', '小食拼盘', '奶茶', '柠檬茶', '鸡米花', '薯条'],
        unsuitable: ['大份量汉堡套餐'],
        theme: '下午茶时光，轻松解馋'
      },
      dinner: {
        suitable: ['多人汉堡套餐', '脆皮童子鸡', '香辣鸡翅', '丰富小食组合'],
        unsuitable: ['单一小食'],
        theme: '丰盛晚餐，满足味蕾'
      },
      supper: {
        suitable: ['小食', '鸡肉卷', '饮品', '鸡米花', '洋葱圈'],
        unsuitable: ['大份量汉堡', '过于油腻'],
        theme: '深夜食堂，解馋不腻'
      }
    }
  },

  // 命名规范
  namingConventions: {
    // 好名字的特征
    goodNameFeatures: [
      '突出"中国汉堡"品类',
      '强调手擀现烤工艺',
      '体现中式风味特色',
      '包含份量信息（单人/双人/家庭）',
      '有食欲感和画面感'
    ],

    // 命名公式
    namingFormulas: [
      '【场景】+【人数】+【特色】+套餐（如：上班族单人饱腹套餐）',
      '【口味】+【人数】+尊享套餐（如：香辣双人尊享套餐）',
      '【主题】+【人数】+欢聚套餐（如：家庭欢聚3人套餐）',
      '【卖点】+【人数】+超值套餐（如：现烤堡胚双人超值套餐）'
    ],

    // 推荐关键词
    recommendedKeywords: {
      工艺: ['手擀现烤', '现做现烤', '新鲜出炉', '匠心制作'],
      份量: ['饱腹', '超值', '丰盛', '大满足', '管饱'],
      情感: ['尊享', '欢聚', '畅享', '乐享', '狂欢'],
      场景: ['上班族', '学生党', '家庭', '情侣', '闺蜜'],
      口味: ['香辣', '奥尔良', '中式风味', '经典', '创新']
    }
  },

  // 竞品差异化
  differentiation: {
    vsTastien: {
      advantage: [
        '堡胚工艺可以强调差异化（如更酥脆、更厚实）',
        '馅料创新（地方特色口味）',
        '价格策略可以更灵活'
      ]
    },
    vsKFCMcD: {
      advantage: [
        '性价比更高',
        '中式口味更地道',
        '堡胚口感独特（现烤酥脆）',
        '更符合中国人口味'
      ]
    }
  },

  // 营销策略
  marketingStrategies: {
    // 套餐卖点提炼
    sellingPoints: [
      '手擀现烤堡胚 - 区别于传统汉堡的最大特色',
      '中式馅料 - 麻婆豆腐、北京烤鸭等创新口味',
      '高性价比 - 比洋快餐更实惠',
      '新鲜出炉 - 强调现做现烤',
      '大份量 - 一个就管饱'
    ],

    // 促销策略
    promotionTactics: [
      '第二份半价 - 适合双人套餐',
      '加购优惠 - +3元得小食，+5元得饮品',
      '满减活动 - 满30减5，满50减10',
      '套餐升级 - 加量不加价',
      '会员专享 - 会员价更优惠'
    ]
  },

  /**
   * 生成品牌知识Prompt文本
   */
  generateKnowledgePrompt() {
    const { burger, wrap, snack, drink, combo } = this.productSystem;
    
    return `
## 不老基中国汉堡品牌知识

### 品牌定位
${this.brand.positioning}
目标客群：${this.brand.targetMarket}
价格区间：${this.brand.priceRange}

### 产品体系（基于实际产品库）

**🍔 ${burger.name}（分类：${burger.category}）**
核心特色：
${burger.features.map(f => `- ${f}`).join('\n')}
代表产品：${burger.examples.join('、')}
搭配建议：${burger.pairing}

**🌯 ${wrap.name}（分类：${wrap.category}）**
核心特色：
${wrap.features.map(f => `- ${f}`).join('\n')}
代表产品：${wrap.examples.join('、')}
搭配建议：${wrap.pairing}

**🍟 ${snack.name}（分类：${snack.category}）**
核心特色：
${snack.features.map(f => `- ${f}`).join('\n')}
代表产品：${snack.examples.join('、')}
搭配建议：${snack.pairing}

**🥤 ${drink.name}（分类：${drink.category}）**
核心特色：
${drink.features.map(f => `- ${f}`).join('\n')}
代表产品：${drink.examples.join('、')}
搭配建议：${drink.pairing}

**📦 ${combo.name}（分类：${combo.category}）**
${combo.pairing}

### 套餐搭配黄金法则
${this.pairingPrinciples.classicFormulas.map(f => 
  `${f.name}：${f.composition}（${f.target}，${f.priceRange}）`
).join('\n')}

### 搭配技巧
${this.pairingPrinciples.pairingTips.map(t => `- ${t}`).join('\n')}

### 命名规范
**好名字的特征**：
${this.namingConventions.goodNameFeatures.map(f => `- ${f}`).join('\n')}

**推荐命名公式**：
${this.namingConventions.namingFormulas.map(f => `- ${f}`).join('\n')}

**推荐关键词**：
${Object.entries(this.namingConventions.recommendedKeywords).map(([cat, words]) => 
  `- ${cat}：${words.join('、')}`
).join('\n')}

### 核心卖点（必须在套餐描述中体现）
${this.marketingStrategies.sellingPoints.map(s => `- ${s}`).join('\n')}
`;
  },

  /**
   * 获取时段搭配建议
   */
  getTimeSlotSuggestion(timeSlot) {
    return this.pairingPrinciples.timeSlotSuggestions[timeSlot] || null;
  },

  /**
   * 获取推荐套餐名称关键词
   */
  getRecommendedKeywords(category) {
    return this.namingConventions.recommendedKeywords[category] || [];
  }
};

module.exports = BrandKnowledge;
