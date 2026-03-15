const XLSX = require('xlsx');
const path = require('path');
const { DouyinOrder, sequelize } = require('../models');
const { v4: uuidv4 } = require('uuid');

class OrderImportService {
  async importFromExcel(filePath) {
    console.log('开始导入订单数据...');
    const startTime = Date.now();

    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet);

    console.log(`读取到 ${data.length} 条记录`);

    let successCount = 0;
    let skipCount = 0;
    let errorCount = 0;
    const errors = [];

    const batchSize = 500;
    const batches = [];
    
    for (let i = 0; i < data.length; i += batchSize) {
      batches.push(data.slice(i, i + batchSize));
    }

    for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
      const batch = batches[batchIndex];
      console.log(`处理第 ${batchIndex + 1}/${batches.length} 批数据...`);

      for (const row of batch) {
        try {
          if (!row['订单ID']) {
            skipCount++;
            continue;
          }

          const orderData = {
            id: uuidv4(),
            orderId: String(row['订单ID'] || ''),
            orderTag: row['订单标签'] || '',
            orderStatus: row['订单状态'] || '',
            afterSaleFlag: row['售后标识'] || '',
            orderTime: this.parseDate(row['下单时间']),
            payTime: this.parseDate(row['支付时间']),
            productName: row['商品名称'] || '',
            productType: row['商品类型'] || '',
            productId: String(row['商品ID'] || ''),
            quantity: parseInt(row['购买数量']) || 1,
            consumerUid: row['消费者UID'] || '',
            currency: row['商品售价币种'] || '人民币',
            unitPrice: parseFloat(row['商品售价（单价）']) || 0,
            originalPrice: parseFloat(row['用户侧划线价']) || 0,
            expectedIncome: parseFloat(row['预计收入']) || 0,
            customerPaid: parseFloat(row['顾客实付金额']) || 0,
            orderReceived: parseFloat(row['订单实收']) || 0,
            merchantSubsidy: row['商家补贴'] || '',
            subsidyDetail: row['商家补贴优惠明细'] || '',
            promoter: row['带货人'] || '',
            promoterRole: row['带货角色'] || '',
            salesChannel: row['成交渠道'] || '',
            couponCode: row['券码'] || '',
            verifyStore: row['核销门店'] || '',
            verifyStatus: row['状态'] || '',
            verifyTime: this.parseDate(row['核销时间']),
            afterSaleId: row['售后编号'] || '',
            afterSaleReason: row['售后原因'] || '',
            refundInitiator: row['退款发起方'] || '',
            refundAmount: parseFloat(row['退款金额']) || 0,
            refundQuantity: parseInt(row['退款券数']) || 0
          };

          await DouyinOrder.upsert(orderData, {
            conflictFields: ['orderId']
          });
          successCount++;

        } catch (error) {
          errorCount++;
          if (errors.length < 20) {
            errors.push({
              orderId: row['订单ID'],
              error: error.message
            });
          }
        }
      }
    }

    const duration = Date.now() - startTime;
    console.log(`导入完成！耗时: ${(duration / 1000).toFixed(2)}秒`);
    console.log(`成功: ${successCount}, 跳过: ${skipCount}, 失败: ${errorCount}`);

    return {
      total: data.length,
      success: successCount,
      skipped: skipCount,
      failed: errorCount,
      duration: duration,
      errors: errors
    };
  }

  parseDate(dateStr) {
    if (!dateStr) return null;
    
    if (typeof dateStr === 'number') {
      const excelEpoch = new Date(1899, 11, 30);
      return new Date(excelEpoch.getTime() + dateStr * 86400000);
    }
    
    if (typeof dateStr === 'string') {
      const parsed = new Date(dateStr.replace(/\//g, '-'));
      if (!isNaN(parsed.getTime())) {
        return parsed;
      }
    }
    
    return null;
  }

  async getImportStats() {
    const totalCount = await DouyinOrder.count();
    const statusCount = await DouyinOrder.findAll({
      attributes: [
        'orderStatus',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: ['orderStatus']
    });
    
    const dateRange = await DouyinOrder.findOne({
      attributes: [
        [sequelize.fn('MIN', sequelize.col('orderTime')), 'minDate'],
        [sequelize.fn('MAX', sequelize.col('orderTime')), 'maxDate']
      ]
    });

    return {
      totalCount,
      statusDistribution: statusCount.reduce((acc, item) => {
        acc[item.orderStatus] = item.dataValues.count;
        return acc;
      }, {}),
      dateRange: {
        start: dateRange?.dataValues?.minDate,
        end: dateRange?.dataValues?.maxDate
      }
    };
  }
}

module.exports = new OrderImportService();
