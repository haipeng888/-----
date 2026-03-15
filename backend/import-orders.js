require('dotenv').config();
const orderImportService = require('./src/services/orderImportService');
const { sequelize, DouyinOrder } = require('./src/models');

async function importOrders() {
  try {
    console.log('正在连接数据库...');
    await sequelize.authenticate();
    console.log('数据库连接成功');

    console.log('正在同步订单表结构...');
    await DouyinOrder.sync({ alter: true });
    console.log('订单表结构同步完成');

    const filePath = 'd:/360MoveData/Users/MagicBook/Desktop/新建文件夹/订单-成交明细-下单时间-2026-01-01_2026-03-11.xlsx';
    
    console.log('\n开始导入订单数据...');
    console.log('文件路径:', filePath);
    
    const result = await orderImportService.importFromExcel(filePath);
    
    console.log('\n========== 导入结果 ==========');
    console.log(`总记录数: ${result.total}`);
    console.log(`成功导入: ${result.success}`);
    console.log(`跳过: ${result.skipped}`);
    console.log(`失败: ${result.failed}`);
    console.log(`耗时: ${(result.duration / 1000).toFixed(2)}秒`);
    
    if (result.errors.length > 0) {
      console.log('\n错误示例:');
      result.errors.forEach((e, i) => {
        console.log(`  ${i + 1}. 订单${e.orderId}: ${e.error}`);
      });
    }

    const stats = await orderImportService.getImportStats();
    console.log('\n========== 数据统计 ==========');
    console.log(`总订单数: ${stats.totalCount}`);
    console.log(`时间范围: ${stats.dateRange.start} ~ ${stats.dateRange.end}`);
    console.log('订单状态分布:', stats.statusDistribution);

    process.exit(0);
  } catch (error) {
    console.error('导入失败:', error);
    process.exit(1);
  }
}

importOrders();
