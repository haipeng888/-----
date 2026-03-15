// AI智能套餐搭配相关类型定义

/**
 * AI生成配置参数
 */
export interface AIGenerationConfig {
  /** 创意程度 1-10，越高越有创意 */
  creativity: number;
  /** 定价策略 */
  priceStrategy: 'aggressive' | 'balanced' | 'conservative';
  /** 优化目标 */
  focusOn: 'profit' | 'sales' | 'balance';
  /** 是否考虑时段因素 */
  considerTimeSlot: boolean;
  /** 目标时段 */
  targetTimeSlot?: 'breakfast' | 'lunch' | 'afternoon' | 'dinner' | 'supper';
  /** 是否启用深度分析 */
  deepAnalysis: boolean;
  /** 学习历史案例数量 */
  learningDepth: number;
  /** 套餐风格偏好 */
  stylePreference?: 'classic' | 'trendy' | 'value' | 'premium';
  /** 目标客群 */
  targetAudience?: 'students' | 'office' | 'family' | 'couples' | 'general';
}

/**
 * 套餐约束条件
 */
export interface PackageConstraints {
  /** 最低毛利率（%） */
  minProfitRate: number;
  /** 套餐人数，默认1 */
  servings?: number;
  /** 用户输入的AI提示词 */
  userPrompt?: string;
  /** AI生成配置 */
  aiConfig?: AIGenerationConfig;
}

/**
 * AI推荐的产品项
 */
export interface AIRecommendedProduct {
  /** 产品ID */
  productId: string;
  /** 产品名称 */
  productName: string;
  /** 数量 */
  quantity: number;
  /** 单位成本 */
  unitCost: number;
}

/**
 * AI套餐推荐结果
 */
export interface AIRecommendation {
  /** 套餐名称 */
  packageName: string;
  /** 套餐描述 */
  description: string;
  /** 产品列表 */
  products: AIRecommendedProduct[];
  /** 总成本 */
  totalCost: number;
  /** 建议售价 */
  suggestedPrice: number;
  /** 毛利率（%） */
  profitRate: number;
  /** 搭配理由 */
  reasoning: string;
}

/**
 * AI生成状态
 */
export interface AIGenerationState {
  /** 是否加载中 */
  loading: boolean;
  /** 错误信息 */
  error: string | null;
  /** 生成结果 */
  result: AIRecommendation | null;
  /** 历史记录 */
  history: AIRecommendation[];
}

/**
 * 数据摘要
 */
export interface AIDataSummary {
  /** 原料数量 */
  materialCount: number;
  /** 产品数量 */
  productCount: number;
  /** 最后更新时间 */
  lastUpdated: number;
}

/**
 * AI服务状态
 */
export interface AIServiceStatus {
  /** 是否已配置API KEY */
  isConfigured: boolean;
  /** 使用的模型 */
  model: string;
  /** 缓存统计 */
  cacheStats: {
    keys: number;
    hits: number;
    misses: number;
  };
}

/**
 * AI生成历史记录
 */
export interface AIPackageHistory {
  /** 记录ID */
  id: string;
  /** 生成时间戳 */
  timestamp: number;
  /** 约束条件 */
  constraints: PackageConstraints;
  /** 生成结果 */
  result: AIRecommendation;
  /** 是否已采纳 */
  isAdopted: boolean;
}

/**
 * 口味偏好选项
 */
export const TASTE_PREFERENCES = [
  { value: '', label: '无特殊要求' },
  { value: '清淡', label: '清淡' },
  { value: '香辣', label: '香辣' },
  { value: '酸甜', label: '酸甜' },
  { value: '咸鲜', label: '咸鲜' },
  { value: '麻辣', label: '麻辣' }
] as const;

/**
 * 套餐人数选项
 */
export const SERVINGS_OPTIONS = [
  { value: 1, label: '单人餐' },
  { value: 2, label: '双人餐' },
  { value: 3, label: '三人餐' },
  { value: 4, label: '四人餐' }
] as const;

/**
 * 默认约束条件
 */
export const DEFAULT_CONSTRAINTS: PackageConstraints = {
  minProfitRate: 30,
  servings: 1,
  userPrompt: '',
  aiConfig: {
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

/**
 * AI配置选项
 */
export const AI_CONFIG_OPTIONS = {
  /** 定价策略选项 */
  priceStrategies: [
    { value: 'aggressive', label: '激进定价', description: '低价吸引客流，追求销量' },
    { value: 'balanced', label: '平衡定价', description: '兼顾利润和竞争力' },
    { value: 'conservative', label: '保守定价', description: '确保高利润率' }
  ],
  /** 优化目标选项 */
  focusOptions: [
    { value: 'profit', label: '利润优先', description: '最大化毛利率' },
    { value: 'sales', label: '销量优先', description: '提升套餐吸引力' },
    { value: 'balance', label: '平衡发展', description: '利润与销量兼顾' }
  ],
  /** 时段选项 */
  timeSlots: [
    { value: 'breakfast', label: '早餐时段', description: '7:00-10:00' },
    { value: 'lunch', label: '午餐时段', description: '11:00-14:00' },
    { value: 'afternoon', label: '下午茶', description: '14:00-17:00' },
    { value: 'dinner', label: '晚餐时段', description: '17:00-21:00' },
    { value: 'supper', label: '夜宵时段', description: '21:00-24:00' }
  ],
  /** 风格偏好选项 */
  stylePreferences: [
    { value: 'classic', label: '经典风格', description: '传统搭配，稳妥可靠' },
    { value: 'trendy', label: '潮流风格', description: '新颖创意，吸引眼球' },
    { value: 'value', label: '超值风格', description: '量大实惠，性价比高' },
    { value: 'premium', label: '高端风格', description: '品质优先，精致体验' }
  ],
  /** 目标客群选项 */
  targetAudiences: [
    { value: 'students', label: '学生群体', description: '价格敏感，追求性价比' },
    { value: 'office', label: '上班族', description: '注重效率，品质要求' },
    { value: 'family', label: '家庭客群', description: '多人分享，营养均衡' },
    { value: 'couples', label: '情侣约会', description: '氛围感，精致搭配' },
    { value: 'general', label: '大众通用', description: '普适性，广泛接受' }
  ]
} as const;
