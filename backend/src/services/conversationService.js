const { v4: uuidv4 } = require('uuid');
const NodeCache = require('node-cache');
const { DouyinOrder, AIPackageLibrary } = require('../models');
const { Op } = require('sequelize');

/**
 * 对话管理服务
 * 管理AI套餐生成的对话上下文和状态
 */
class ConversationService {
  constructor() {
    // 对话缓存（30分钟过期）
    this.conversations = new NodeCache({ stdTTL: 1800, checkperiod: 300 });
    
    // 最大对话轮数
    this.maxRounds = 20;
    
    // 最大上下文token数（预留空间）
    this.maxContextTokens = 3000;
  }

  /**
   * 创建新对话
   * @param {Object} options - 对话配置
   * @returns {Object} 对话会话
   */
  createConversation(options = {}) {
    const conversationId = uuidv4();
    const conversation = {
      id: conversationId,
      createdAt: new Date(),
      updatedAt: new Date(),
      messages: [],
      context: {
        // 当前套餐约束条件
        constraints: {
          servings: options.servings || 1,
          minProfitRate: options.minProfitRate || 30,
          userPrompt: '',
          aiConfig: options.aiConfig || this.getDefaultAIConfig()
        },
        // 已生成的套餐方案
        generatedPackages: [],
        // 用户偏好学习
        preferences: {
          likedProducts: [],
          dislikedProducts: [],
          priceRange: null,
          style