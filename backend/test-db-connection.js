/**
 * 数据库连接测试脚本
 * 用于诊断远程数据库连接问题
 */

const mysql = require('mysql2/promise');

// 数据库配置
const dbConfig = {
  host: '39.108.210.80',
  port: 3306,
  user: 'bulaoji',
  password: 'Laochen3344',
  database: 'bulaoji_db',
  // 连接超时设置
  connectTimeout: 10000, // 10秒
  acquireTimeout: 10000,
  timeout: 10000
};

console.log('==========================================');
console.log('  数据库连接测试');
console.log('==========================================');
console.log('');
console.log('连接配置:');
console.log(`  主机: ${dbConfig.host}:${dbConfig.port}`);
console.log(`  用户: ${dbConfig.user}`);
console.log(`  数据库: ${dbConfig.database}`);
console.log(`  超时: ${dbConfig.connectTimeout}ms`);
console.log('');

async function testConnection() {
  let connection;
  try {
    console.log('⏳ 正在连接数据库...');
    console.time('连接耗时');
    
    connection = await mysql.createConnection(dbConfig);
    
    console.timeEnd('连接耗时');
    console.log('✅ 数据库连接成功！');
    console.log('');
    
    // 测试查询
    console.log('⏳ 执行测试查询...');
    const [rows] = await connection.execute('SELECT 1 as test, NOW() as server_time');
    console.log('✅ 查询成功！');
    console.log('  服务器时间:', rows[0].server_time);
    console.log('');
    
    // 检查数据库表
    console.log('⏳ 检查数据库表...');
    const [tables] = await connection.execute('SHOW TABLES');
    console.log(`✅ 发现 ${tables.length} 个表:`);
    tables.forEach((table, index) => {
      const tableName = Object.values(table)[0];
      console.log(`  ${index + 1}. ${tableName}`);
    });
    
    console.log('');
    console.log('==========================================');
    console.log('  所有测试通过！数据库连接正常');
    console.log('==========================================');
    
  } catch (error) {
    console.timeEnd('连接耗时');
    console.log('');
    console.log('❌ 连接失败！');
    console.log('');
    console.log('错误信息:');
    console.log(`  代码: ${error.code}`);
    console.log(`  错误号: ${error.errno}`);
    console.log(`  系统调用: ${error.syscall}`);
    console.log(`  消息: ${error.message}`);
    console.log('');
    console.log('==========================================');
    console.log('  可能的解决方案:');
    console.log('==========================================');
    console.log('');
    console.log('1. 检查服务器防火墙是否开放3306端口:');
    console.log('   sudo ufw status');
    console.log('   sudo ufw allow 3306/tcp');
    console.log('');
    console.log('2. 检查MySQL是否允许远程连接:');
    console.log('   sudo nano /etc/mysql/mysql.conf.d/mysqld.cnf');
    console.log('   确保: bind-address = 0.0.0.0');
    console.log('');
    console.log('3. 检查MySQL用户权限:');
    console.log('   mysql -u root -p');
    console.log("   SELECT user, host FROM mysql.user WHERE user='root';");
    console.log("   确保有 'root'@'%' 用户");
    console.log('');
    console.log('4. 检查云服务器安全组:');
    console.log('   登录阿里云/腾讯云控制台');
    console.log('   添加3306端口入站规则');
    console.log('');
    console.log('5. 测试服务器端口连通性:');
    console.log('   telnet 39.108.210.80 3306');
    console.log('');
    
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('');
      console.log('连接已关闭');
    }
  }
}

testConnection();
