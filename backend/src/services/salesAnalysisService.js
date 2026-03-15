const { DouyinOrder, sequelize } = require('../models');
const { Op } = require('sequelize');

class SalesAnalysisService {
  async getHotProducts(limit = 20) {
    const result = await DouyinOrder.findAll({
      attributes: [
        'product_name',
        [sequelize.fn('COUNT', sequelize.col('id')), 'orderCount'],
        [sequelize.fn('SUM', sequelize.col('quantity')), 'totalQuantity'],
        [sequelize.fn('SUM', sequelize.col('order_received')), 'totalRevenue'],
        [sequelize.fn('AVG', sequelize.col('unit_price')), 'avgPrice'],
        [sequelize.fn('AVG', sequelize.col('customer_paid')), 'avgPaid']
      ],
      where: {
        order_status: { [Op.in]: ['已完成', '待使用'] }
      },
      group: ['product_name'],
      order: [[sequelize.literal('totalQuantity'), 'DESC']],
      limit: limit,
      raw: true
    });

    return result.map(item => ({
      productName: item.product_name,
      orderCount: parseInt(item.orderCount) || 0,
      totalQuantity: parseInt(item.totalQuantity) || 0,
      totalRevenue: parseFloat(item.totalRevenue) || 0,
      avgPrice: parseFloat(item.avgPrice) || 0,
      avgPaid: parseFloat(item.avgPaid) || 0
    }));
  }

  async getTimeSlotAnalysis() {
    const result = await DouyinOrder.findAll({
      attributes: [
        [sequelize.fn('HOUR', sequelize.col('order_time')), 'hour'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'orderCount'],
        [sequelize.fn('SUM', sequelize.col('quantity')), 'totalQuantity'],
        [sequelize.fn('SUM', sequelize.col('order_received')), 'totalRevenue']
      ],
      where: {
        order_status: { [Op.in]: ['已完成', '待使用'] },
        order_time: { [Op.ne]: null }
      },
      group: [sequelize.fn('HOUR', sequelize.col('order_time'))],
      order: [[sequelize.literal('hour'), 'ASC']],
      raw: true
    });

    const timeSlots = {
      breakfast: { range: '06-10', count: 0, revenue: 0 },
      lunch: { range: '11-14', count: 0, revenue: 0 },
      afternoon: { range: '15-17', count: 0, revenue: 0 },
      dinner: { range: '18-21', count: 0, revenue: 0 },
      supper: { range: '22-02', count: 0, revenue: 0 }
    };

    result.forEach(item => {
      const hour = parseInt(item.hour);
      const count = parseInt(item.orderCount) || 0;
      const revenue = parseFloat(item.totalRevenue) || 0;

      if (hour >= 6 && hour < 10) {
        timeSlots.breakfast.count += count;
        timeSlots.breakfast.revenue += revenue;
      } else if (hour >= 11 && hour < 14) {
        timeSlots.lunch.count += count;
        timeSlots.lunch.revenue += revenue;
      } else if (hour >= 15 && hour < 17) {
        timeSlots.afternoon.count += count;
        timeSlots.afternoon.revenue += revenue;
      } else if (hour >= 18 && hour < 21) {
        timeSlots.dinner.count += count;
        timeSlots.dinner.revenue += revenue;
      } else {
        timeSlots.supper.count += count;
        timeSlots.supper.revenue += revenue;
      }
    });

    return timeSlots;
  }

  async getChannelAnalysis() {
    const result = await DouyinOrder.findAll({
      attributes: [
        'sales_channel',
        [sequelize.fn('COUNT', sequelize.col('id')), 'orderCount'],
        [sequelize.fn('SUM', sequelize.col('order_received')), 'totalRevenue']
      ],
      where: {
        order_status: { [Op.in]: ['已完成', '待使用'] }
      },
      group: ['sales_channel'],
      order: [[sequelize.literal('orderCount'), 'DESC']],
      raw: true
    });

    return result.map(item => ({
      channel: item.sales_channel || '未知',
      orderCount: parseInt(item.orderCount) || 0,
      totalRevenue: parseFloat(item.totalRevenue) || 0
    }));
  }

  async getPriceRangeAnalysis() {
    const result = await sequelize.query(`
      SELECT 
        CASE 
          WHEN unit_price < 10 THEN '0-10元'
          WHEN unit_price < 20 THEN '10-20元'
          WHEN unit_price < 30 THEN '20-30元'
          WHEN unit_price < 50 THEN '30-50元'
          ELSE '50元以上'
        END as price_range,
        COUNT(*) as order_count,
        SUM(quantity) as total_quantity,
        SUM(order_received) as total_revenue
      FROM douyin_orders
      WHERE order_status IN ('已完成', '待使用')
      GROUP BY price_range
      ORDER BY 
        CASE price_range
          WHEN '0-10元' THEN 1
          WHEN '10-20元' THEN 2
          WHEN '20-30元' THEN 3
          WHEN '30-50元' THEN 4
          ELSE 5
        END
    `, { type: sequelize.QueryTypes.SELECT });

    return result;
  }

  async getRefundAnalysis() {
    const result = await DouyinOrder.findAll({
      attributes: [
        'product_name',
        [sequelize.fn('COUNT', sequelize.col('id')), 'totalCount'],
        [sequelize.fn('SUM', sequelize.literal("CASE WHEN order_status = '未使用取消' OR after_sale_flag = '有退款' THEN 1 ELSE 0 END")), 'refundCount'],
        [sequelize.fn('SUM', sequelize.col('refund_amount')), 'totalRefund']
      ],
      group: ['product_name'],
      having: sequelize.literal('refundCount > 0'),
      order: [[sequelize.literal('refundCount'), 'DESC']],
      limit: 10,
      raw: true
    });

    return result.map(item => ({
      productName: item.product_name,
      totalCount: parseInt(item.totalCount) || 0,
      refundCount: parseInt(item.refundCount) || 0,
      refundRate: ((parseInt(item.refundCount) / parseInt(item.totalCount)) * 100).toFixed(2) + '%',
      totalRefund: parseFloat(item.totalRefund) || 0
    }));
  }

  async getPromoterAnalysis() {
    const result = await DouyinOrder.findAll({
      attributes: [
        'promoter',
        'promoter_role',
        [sequelize.fn('COUNT', sequelize.col('id')), 'orderCount'],
        [sequelize.fn('SUM', sequelize.col('order_received')), 'totalRevenue']
      ],
      where: {
        order_status: { [Op.in]: ['已完成', '待使用'] },
        promoter: { [Op.ne]: '' }
      },
      group: ['promoter', 'promoter_role'],
      order: [[sequelize.literal('totalRevenue'), 'DESC']],
      limit: 20,
      raw: true
    });

    return result.map(item => ({
      promoter: item.promoter,
      role: item.promoter_role,
      orderCount: parseInt(item.orderCount) || 0,
      totalRevenue: parseFloat(item.totalRevenue) || 0
    }));
  }

  async getWeeklyTrend() {
    const result = await DouyinOrder.findAll({
      attributes: [
        [sequelize.fn('DATE', sequelize.col('order_time')), 'date'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'orderCount'],
        [sequelize.fn('SUM', sequelize.col('order_received')), 'totalRevenue']
      ],
      where: {
        order_status: { [Op.in]: ['已完成', '待使用'] },
        order_time: { [Op.ne]: null }
      },
      group: [sequelize.fn('DATE', sequelize.col('order_time'))],
      order: [[sequelize.literal('date'), 'DESC']],
      limit: 30,
      raw: true
    });

    return result.map(item => ({
      date: item.date,
      orderCount: parseInt(item.orderCount) || 0,
      totalRevenue: parseFloat(item.totalRevenue) || 0
    })).reverse();
  }

  async getAIInsights() {
    const [
      hotProducts,
      timeSlots,
      channels,
      priceRanges,
      refunds,
      weeklyTrend
    ] = await Promise.all([
      this.getHotProducts(15),
      this.getTimeSlotAnalysis(),
      this.getChannelAnalysis(),
      this.getPriceRangeAnalysis(),
      this.getRefundAnalysis(),
      this.getWeeklyTrend()
    ]);

    const insights = {
      hotProducts,
      timeSlots,
      channels,
      priceRanges,
      refunds,
      weeklyTrend,
      summary: {
        totalProducts: hotProducts.length,
        topProduct: hotProducts[0]?.productName || '暂无数据',
        topProductSales: hotProducts[0]?.totalQuantity || 0,
        peakTimeSlot: this.getPeakTimeSlot(timeSlots),
        bestPriceRange: this.getBestPriceRange(priceRanges),
        mainChannel: channels[0]?.channel || '未知'
      }
    };

    return insights;
  }

  getPeakTimeSlot(timeSlots) {
    let max = { name: '午餐', count: 0 };
    for (const [name, data] of Object.entries(timeSlots)) {
      if (data.count > max.count) {
        max = { name: this.getTimeSlotName(name), count: data.count };
      }
    }
    return max.name;
  }

  getTimeSlotName(key) {
    const names = {
      breakfast: '早餐',
      lunch: '午餐',
      afternoon: '下午茶',
      dinner: '晚餐',
      supper: '夜宵'
    };
    return names[key] || key;
  }

  getBestPriceRange(priceRanges) {
    if (!priceRanges || priceRanges.length === 0) return '未知';
    const best = priceRanges.reduce((a, b) => 
      (a.order_count > b.order_count) ? a : b
    );
    return best.price_range;
  }

  generateAIPrompt(insights) {
    let prompt = '';

    if (insights.hotProducts && insights.hotProducts.length > 0) {
      prompt += `\n【🔥 热销产品TOP10 - 学习成功规律】\n`;
      prompt += insights.hotProducts.slice(0, 10).map((p, i) => 
        `${i + 1}. ${p.productName}: 销量${p.totalQuantity}份, 收入¥${p.totalRevenue.toFixed(0)}, 均价¥${p.avgPrice.toFixed(1)}`
      ).join('\n');
      prompt += '\n💡 分析：这些是市场验证过的成功产品，学习其命名风格、定价策略、搭配组合\n';
    }

    if (insights.timeSlots) {
      const ts = insights.timeSlots;
      prompt += `\n【⏰ 时段销售分析 - 指导时段套餐设计】\n`;
      prompt += `- 早餐(06-10点): ${ts.breakfast.count}单, ¥${ts.breakfast.revenue.toFixed(0)}\n`;
      prompt += `- 午餐(11-14点): ${ts.lunch.count}单, ¥${ts.lunch.revenue.toFixed(0)}\n`;
      prompt += `- 下午茶(15-17点): ${ts.afternoon.count}单, ¥${ts.afternoon.revenue.toFixed(0)}\n`;
      prompt += `- 晚餐(18-21点): ${ts.dinner.count}单, ¥${ts.dinner.revenue.toFixed(0)}\n`;
      prompt += `- 夜宵(22-02点): ${ts.supper.count}单, ¥${ts.supper.revenue.toFixed(0)}\n`;
      prompt += `💡 高峰时段是${insights.summary.peakTimeSlot}，设计套餐时要重点考虑这个时段的需求\n`;
    }

    if (insights.priceRanges && insights.priceRanges.length > 0) {
      prompt += `\n【💰 价格带分析 - 定价参考】\n`;
      prompt += insights.priceRanges.map(p => 
        `- ${p.price_range}: ${p.order_count}单, ¥${(p.total_revenue || 0).toFixed(0)}`
      ).join('\n');
      prompt += `\n💡 最佳价格带是${insights.summary.bestPriceRange}，定价时参考这个区间\n`;
    }

    if (insights.channels && insights.channels.length > 0) {
      prompt += `\n【📱 成交渠道分析】\n`;
      prompt += insights.channels.slice(0, 5).map(c => 
        `- ${c.channel}: ${c.orderCount}单, ¥${c.totalRevenue.toFixed(0)}`
      ).join('\n');
      prompt += `\n💡 主要流量来源是${insights.summary.mainChannel}，套餐命名要考虑搜索优化\n`;
    }

    if (insights.refunds && insights.refunds.length > 0) {
      prompt += `\n【⚠️ 高退款产品 - 避免踩坑】\n`;
      prompt += insights.refunds.slice(0, 5).map(r => 
        `- ${r.productName}: 退款率${r.refundRate}`
      ).join('\n');
      prompt += '\n💡 这些产品可能存在问题，设计类似套餐时要注意\n';
    }

    return prompt;
  }
}

module.exports = new SalesAnalysisService();
