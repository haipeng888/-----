const { sequelize } = require('../config/database');
const { DataTypes } = require('sequelize');

/**
 * AI生成套餐库模型
 * 存储所有AI生成的套餐方案，用于智能推荐
 */
const AIPackageLibrary = sequelize.define('AIPackageLibrary', {
  id: {
    type: DataTypes.STRING(50),
    primaryKey: true
  },
  // 套餐名称
  packageName: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  // 套餐描述
  description: {
    type: DataTypes.TEXT
  },
  // 产品列表（JSON格式）
  products: {
    type: DataTypes.JSON,
    allowNull: false
  },
  // 总成本
  totalCost: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  // 建议售价
  suggestedPrice: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  // 毛利率
  profitRate: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 0
  },
  // 搭配理由
  reasoning: {
    type: DataTypes.TEXT
  },
  // 约束条件（用于匹配）
  constraints: {
    type: DataTypes.JSON,
    allowNull: false
  },
  // 约束条件哈希（用于快速匹配）
  constraintsHash: {
    type: DataTypes.STRING(32),
    allowNull: false,
    index: true
  },
  // 目标售价
  targetPrice: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  // 最低毛利率
  minProfitRate: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 0
  },
  // 套餐人数
  servings: {
    type: DataTypes.INTEGER,
    defaultValue: 1
  },
  // 口味偏好
  tastePreference: {
    type: DataTypes.STRING(50)
  },
  // 特殊要求
  requirements: {
    type: DataTypes.TEXT
  },
  // 使用次数（热度）
  usageCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  // 是否被采纳
  isAdopted: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  // 评分（1-5星）
  rating: {
    type: DataTypes.DECIMAL(2, 1),
    defaultValue: 0
  },
  // 标签（用于分类）
  tags: {
    type: DataTypes.JSON,
    defaultValue: []
 }
}, {
  tableName: 'ai_package_library',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  underscored: true
});

module.exports = AIPackageLibrary;
