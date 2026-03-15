const crypto = require('crypto');
const AIPackageLibrary = require('../models/aiPackageLibrary');

/**
 * AI套餐库服务
 * 管理AI生成的套餐方案，提供智能推荐功能
 */
class AIPackageLibraryService {
  /**
   * 生成约束条件的哈希值（用于快速匹配）
   * @param {Object} constraints - 约束条件
   * @returns {string} MD5哈希值
   */
  generateConstraintsHash(constraints) {
    const key = JSON.stringify({
      targetPrice: constraints.targetPrice,
      minProfitRate: constraints.minProfitRate,
      servings: constraints.servings,
      tastePreference: constraints.tastePreference || '',
      requirements: constraints.requirements || ''
    });
    return crypto.createHash('md5').update(key).digest('hex');
  }

  /**
   * 计算约束条件的相似度
   * @param {Object} constraints1 - 约束条件1
   * @param {Object} constraints2 - 约束条件2
   * @returns {number} 相似度（0-1）
   */
  calculateSimilarity(constraints1, constraints2) {
    let score = 0;
    let totalWeight = 0;

    // 目标售价权重：40%（允许±20%误差）
    const priceDiff = Math.abs(constraints1.targetPrice - constraints2.targetPrice);
    const priceTolerance = constraints1.targetPrice * 0.2;
    if (priceDiff <= priceTolerance) {
      score += 0.4 * (1 - priceDiff / priceTolerance);
    }
    totalWeight += 0.4;

    // 毛利率权重：30%（允许±10%误差）
    const profitDiff = Math.abs(constraints1.minProfitRate - constraints2.minProfitRate);
    if (profitDiff <= 10) {
      score += 0.3 * (1 - profitDiff / 10);
    }
    totalWeight += 0.3;

    // 套餐人数权重：20%（必须完全匹配）
    if (constraints1.servings === constraints2.servings) {
      score += 0.2;
    }
    totalWeight += 0.2;

    // 口味偏好权重：10%（必须完全匹配）
    if ((constraints1.tastePreference || '') === (constraints2.tastePreference || '')) {
      score += 0.1;
    }
    totalWeight += 0.1;

    return totalWeight > 0 ? score / totalWeight : 0;
  }

  /**
   * 从历史库中查找相似套餐
   * @param {Object} constraints - 约束条件
   * @param {number} similarityThreshold - 相似度阈值（默认0.8）
   * @returns {Promise<Object|null>} 匹配的套餐或null
   */
  async findSimilarPackage(constraints, similarityThreshold = 0.8) {
    try {
      // 1. 先尝试精确匹配（哈希值相同）
      const hash = this.generateConstraintsHash(constraints);
      const exactMatch = await AIPackageLibrary.findOne({
        where: { constraintsHash: hash },
        order: [['usageCount', 'DESC'], ['rating', 'DESC']]
      });

      if (exactMatch) {
        console.log('找到精确匹配的套餐:', exactMatch.packageName);
        await this.incrementUsageCount(exactMatch.id);
        return exactMatch;
      }

      // 2. 如果没有精确匹配，查找相似度高的套餐
      const candidates = await AIPackageLibrary.findAll({
        where: {
          servings: constraints.servings, // 人数必须相同
          targetPrice: {
            // 目标售价在±30%范围内
            $between: [
              constraints.targetPrice * 0.7,
              constraints.targetPrice * 1.3
            ]
          }
        },
        order: [['usageCount', 'DESC']],
        limit: 20
      });

      // 计算相似度，找到最佳匹配
      let bestMatch = null;
      let bestSimilarity = 0;

      for (const candidate of candidates) {
        const similarity = this.calculateSimilarity(constraints, candidate.constraints);
        if (similarity >= similarityThreshold && similarity > bestSimilarity) {
          bestSimilarity = similarity;
          bestMatch = candidate;
        }
      }

      if (bestMatch) {
        console.log(`找到相似度${(bestSimilarity * 100).toFixed(1)}%的套餐:`, bestMatch.packageName);
        await this.incrementUsageCount(bestMatch.id);
        return bestMatch;
      }

      return null;
    } catch (error) {
      console.error('查找相似套餐失败:', error);
      return null;
    }
  }

  /**
   * 保存AI生成的套餐到库中
   * @param {Object} packageData - 套餐数据
   * @param {Object} constraints - 约束条件
   * @returns {Promise<Object>} 保存的套餐
   */
  async savePackage(packageData, constraints) {
    try {
      const id = `AI_PKG_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const record = await AIPackageLibrary.create({
        id,
        packageName: packageData.packageName,
        description: packageData.description,
        products: packageData.products,
        totalCost: packageData.totalCost,
        suggestedPrice: packageData.suggestedPrice,
        profitRate: packageData.profitRate,
        reasoning: packageData.reasoning,
        constraints: constraints,
        constraintsHash: this.generateConstraintsHash(constraints),
        targetPrice: constraints.targetPrice,
        minProfitRate: constraints.minProfitRate,
        servings: constraints.servings,
        tastePreference: constraints.tastePreference || '',
        requirements: constraints.requirements || '',
        usageCount: 1,
        isAdopted: false,
        rating: 0,
        tags: this.generateTags(packageData, constraints)
      });

      console.log('AI套餐已保存到库中:', record.packageName);
      return record;
    } catch (error) {
      console.error('保存AI套餐失败:', error);
      throw error;
    }
  }

  /**
   * 生成套餐标签
   * @param {Object} packageData - 套餐数据
   * @param {Object} constraints - 约束条件
   * @returns {Array} 标签列表
   */
  generateTags(packageData, constraints) {
    const tags = [];
    
    // 根据人数添加标签
    if (constraints.servings === 1) tags.push('单人餐');
    else if (constraints.servings === 2) tags.push('双人餐');
    else if (constraints.servings >= 3) tags.push('多人餐');
    
    // 根据价格添加标签
    if (constraints.targetPrice <= 20) tags.push('经济型');
    else if (constraints.targetPrice <= 40) tags.push('标准型');
    else tags.push('豪华型');
    
    // 根据毛利率添加标签
    if (constraints.minProfitRate >= 50) tags.push('高利润');
    else if (constraints.minProfitRate >= 35) tags.push('中利润');
    else tags.push('引流款');
    
    // 根据口味添加标签
    if (constraints.tastePreference) {
      tags.push(constraints.tastePreference);
    }
    
    // 根据产品数量添加标签
    const productCount = packageData.products?.length || 0;
    if (productCount <= 2) tags.push('精简套餐');
    else if (productCount <= 4) tags.push('标准套餐');
    else tags.push('丰富套餐');
    
    return tags;
  }

  /**
   * 增加套餐使用次数
   * @param {string} id - 套餐ID
   */
  async incrementUsageCount(id) {
    try {
      await AIPackageLibrary.increment('usageCount', {
        where: { id }
      });
    } catch (error) {
      console.error('增加使用次数失败:', error);
    }
  }

  /**
   * 获取热门套餐（按使用次数排序）
   * @param {number} limit - 数量限制
   * @returns {Promise<Array>} 热门套餐列表
   */
  async getPopularPackages(limit = 10) {
    try {
      return await AIPackageLibrary.findAll({
        order: [['usageCount', 'DESC'], ['rating', 'DESC']],
        limit
      });
    } catch (error) {
      console.error('获取热门套餐失败:', error);
      return [];
    }
  }

  /**
   * 评分套餐
   * @param {string} id - 套餐ID
   * @param {number} rating - 评分（1-5）
   */
  async ratePackage(id, rating) {
    try {
      await AIPackageLibrary.update(
        { rating },
        { where: { id } }
      );
    } catch (error) {
      console.error('评分失败:', error);
    }
  }

  /**
   * 标记套餐为已采纳
   * @param {string} id - 套餐ID
   */
  async adoptPackage(id) {
    try {
      await AIPackageLibrary.update(
        { isAdopted: true },
        { where: { id } }
      );
    } catch (error) {
      console.error('标记采纳失败:', error);
    }
  }

  /**
   * 获取套餐库统计
   * @returns {Promise<Object>} 统计信息
   */
  async getStats() {
    try {
      const total = await AIPackageLibrary.count();
      const adopted = await AIPackageLibrary.count({ where: { isAdopted: true } });
      const totalUsage = await AIPackageLibrary.sum('usageCount');
      
      return {
        total,
        adopted,
        totalUsage: totalUsage || 0,
        adoptionRate: total > 0 ? ((adopted / total) * 100).toFixed(2) : 0
      };
    } catch (error) {
      console.error('获取统计失败:', error);
      return { total: 0, adopted: 0, totalUsage: 0, adoptionRate: 0 };
    }
  }
}

module.exports = new AIPackageLibraryService();
