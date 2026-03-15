/**
 * 不老基毛利测算工具 - 完整后端服务
 * 包含所有API接口实现
 */

// 加载环境变量（必须在其他代码之前）
const path = require('path');
const fs = require('fs');

// 使用 dotenv 加载环境配置文件
// 本地开发使用 .env.local (连接远程数据库)，服务器使用 .env
const envFile = process.env.NODE_ENV === 'local' ? '.env.local' : '.env';
try {
  require('dotenv').config({ path: path.join(__dirname, envFile) });
  console.log(`✅ 已加载 ${envFile} 文件`);
  console.log(`📍 当前环境: ${process.env.NODE_ENV || 'production'}`);
} catch (error) {
  console.log('⚠️ dotenv 加载失败，使用默认配置:', error.message);
}

const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const multer = require('multer');
const xlsx = require('xlsx');

// 导入缓存中间件
const { cacheMiddleware, clearCache, getCacheStats, clearAllCache } = require('./src/middleware/cache');

// 辅助函数：安全解析 linked_products
const parseLinkedProducts = (data) => {
  if (!data) return [];

  // 如果已经是数组，直接返回
  if (Array.isArray(data)) return data;

  // 如果是对象，直接返回
  if (typeof data === 'object') return [data];

  // 如果是字符串
  if (typeof data === 'string') {
    // 处理 [object Object] 这种错误格式
    if (data.includes('[object Object]')) {
      return [];
    }

    try {
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch (e) {
      return [];
    }
  }

  return [];
};

const app = express();
const PORT = process.env.PORT || 3000;

// 打印数据库配置（调试用，生产环境请删除）
console.log('数据库配置:', {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD ? '******' : '(空)',
  database: process.env.DB_NAME || 'bulaoji_db'
});

// 中间件 - CORS配置
const corsOptions = {
  origin: function (origin, callback) {
    // 允许所有来源（开发环境）
    // 生产环境可以改为：['http://localhost:5173', 'http://your-domain.com']
    callback(null, true);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
};
app.use(cors(corsOptions));
app.use(express.json());

// 数据库配置
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'bulaoji_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

// 文件上传配置
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// 初始化数据库
async function initDatabase() {
  const connection = await pool.getConnection();
  try {
    // 创建原料表
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS materials (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        category VARCHAR(50) NOT NULL,
        unit VARCHAR(20) NOT NULL,
        purchase_price DECIMAL(10,4) NOT NULL DEFAULT 0,
        yield_rate DECIMAL(5,2) NOT NULL DEFAULT 100,
        supplier VARCHAR(100),
        remark TEXT,
        bulk_purchase_price DECIMAL(10,2) NOT NULL DEFAULT 0,
        bulk_quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
        bulk_unit VARCHAR(20) DEFAULT '件',
        price_calc_mode VARCHAR(10) DEFAULT 'auto',
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL
      )
    `);

    // 创建产品表
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS products (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        category VARCHAR(50) NOT NULL,
        unit_cost DECIMAL(10,4) NOT NULL DEFAULT 0,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL
      )
    `);

    // 创建产品配方明细表
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS product_materials (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id VARCHAR(50) NOT NULL,
        material_id VARCHAR(50) NOT NULL,
        material_name VARCHAR(100) NOT NULL,
        net_quantity DECIMAL(10,4) NOT NULL,
        gross_quantity DECIMAL(10,4) NOT NULL,
        is_cost_reference BOOLEAN NOT NULL DEFAULT TRUE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      )
    `);

    // 创建抖音套餐表
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS douyin_packages (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        platform_coupon_id VARCHAR(100),
        sale_price DECIMAL(10,2) NOT NULL DEFAULT 0,
        original_price DECIMAL(10,2) NOT NULL DEFAULT 0,
        promotional_price DECIMAL(10,2) NOT NULL DEFAULT 0,
        stock VARCHAR(100),
        channel VARCHAR(50),
        sale_start_time VARCHAR(50),
        sale_end_time VARCHAR(50),
        status VARCHAR(20),
        merchant_id VARCHAR(100),
        merchant_name VARCHAR(100),
        type VARCHAR(50),
        store_count INT DEFAULT 0,
        coupon_type VARCHAR(50),
        available_days VARCHAR(100),
        unavailable_days VARCHAR(100),
        available_hours VARCHAR(100),
        linked_products JSON,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL
      )
    `);

    // 创建测算记录表
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS calculation_records (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        type VARCHAR(20) NOT NULL,
        params JSON NOT NULL,
        result JSON NOT NULL,
        notes TEXT,
        tags JSON,
        is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL
      )
    `);

    // 创建操作日志表
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS operation_logs (
        id VARCHAR(100) PRIMARY KEY,
        timestamp BIGINT NOT NULL,
        operator VARCHAR(50) NOT NULL,
        type VARCHAR(20) NOT NULL,
        target_type VARCHAR(20) NOT NULL,
        target_id VARCHAR(50),
        target_name VARCHAR(100),
        description TEXT NOT NULL,
        details JSON
      )
    `);

    // 创建导入历史表
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS import_history (
        id VARCHAR(100) PRIMARY KEY,
        timestamp BIGINT NOT NULL,
        operator VARCHAR(50) NOT NULL,
        file_name VARCHAR(200) NOT NULL,
        material_count INT NOT NULL DEFAULT 0,
        product_count INT NOT NULL DEFAULT 0,
        import_mode VARCHAR(20),
        status VARCHAR(20) NOT NULL,
        errors JSON
      )
    `);

    // 创建抖音导入历史表
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS douyin_import_history (
        id VARCHAR(100) PRIMARY KEY,
        timestamp BIGINT NOT NULL,
        operator VARCHAR(50) NOT NULL,
        file_name VARCHAR(200) NOT NULL,
        package_count INT NOT NULL DEFAULT 0,
        status VARCHAR(20) NOT NULL,
        errors JSON
      )
    `);

    // 创建方案对比表
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS comparison_schemes (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        description VARCHAR(500),
        color VARCHAR(20) NOT NULL DEFAULT '#409EFF',
        record_id VARCHAR(100) NOT NULL,
        created_at BIGINT NOT NULL,
        FOREIGN KEY (record_id) REFERENCES calculation_records(id) ON DELETE CASCADE
      )
    `);

    // 创建原料分类表
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS material_categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        category_value VARCHAR(50) NOT NULL UNIQUE,
        category_label VARCHAR(100) NOT NULL,
        sort_order INT DEFAULT 0,
        created_at BIGINT NOT NULL DEFAULT 0
      )
    `);

    // 插入默认分类（如果不存在）
    const [existingCats] = await connection.execute('SELECT COUNT(*) as count FROM material_categories');
    if (existingCats[0].count === 0) {
      const now = Date.now();
      await connection.execute(`
        INSERT INTO material_categories (category_value, category_label, sort_order, created_at) VALUES
        ('meat', '肉类', 0, ?),
        ('vegetable', '蔬菜', 1, ?),
        ('seasoning', '调料', 2, ?),
        ('packaging', '包装', 3, ?),
        ('other', '其他', 4, ?)
      `, [now, now, now, now, now]);
      console.log('默认分类已创建');
    }

    // 创建AI套餐生成历史表
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS ai_package_history (
        id VARCHAR(50) PRIMARY KEY,
        timestamp BIGINT NOT NULL,
        constraints_json TEXT NOT NULL,
        result_json TEXT NOT NULL,
        is_adopted BOOLEAN DEFAULT FALSE,
        created_at BIGINT NOT NULL DEFAULT 0
      )
    `);

    console.log('数据库表初始化完成');
  } finally {
    connection.release();
  }
}

// ==================== 原料档案 API ====================

// 获取原料列表 - 缓存15分钟
// 获取分类列表
app.get('/api/materials/categories', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM material_categories ORDER BY sort_order, id');
    
    if (rows.length === 0) {
      const defaultCategories = [
        { value: 'meat', label: '肉类' },
        { value: 'vegetable', label: '蔬菜' },
        { value: 'seasoning', label: '调料' },
        { value: 'packaging', label: '包装' },
        { value: 'other', label: '其他' }
      ];
      return res.json({ code: 200, message: 'success', data: defaultCategories });
    }
    
    const categories = rows.map(row => ({
      value: row.category_value,
      label: row.category_label
    }));
    
    res.json({ code: 200, message: 'success', data: categories });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 保存分类列表（全量更新）
app.post('/api/materials/categories', async (req, res) => {
  try {
    const { categories } = req.body;
    
    if (!Array.isArray(categories) || categories.length === 0) {
      return res.status(400).json({ code: 400, message: '请提供分类列表' });
    }
    
    for (const cat of categories) {
      if (!cat.value || !cat.label) {
        return res.status(400).json({ code: 400, message: '分类编码和名称不能为空' });
      }
    }
    
    const [existingRows] = await pool.execute('SELECT category_value FROM material_categories');
    const existingValues = existingRows.map(row => row.category_value);
    const newValues = categories.map(c => c.value);
    
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      
      const toDelete = existingValues.filter(v => !newValues.includes(v));
      for (const value of toDelete) {
        const [usage] = await connection.execute(
          'SELECT COUNT(*) as count FROM materials WHERE category = ?',
          [value]
        );
        if (usage[0].count > 0) {
          throw new Error(`分类 "${value}" 下还有原料，无法删除`);
        }
      }
      
      if (toDelete.length > 0) {
        const deletePlaceholders = toDelete.map(() => '?').join(',');
        await connection.execute(
          `DELETE FROM material_categories WHERE category_value IN (${deletePlaceholders})`,
          toDelete
        );
      }
      
      await connection.execute('DELETE FROM material_categories');
      
      for (let i = 0; i < categories.length; i++) {
        const cat = categories[i];
        await connection.execute(
          'INSERT INTO material_categories (category_value, category_label, sort_order) VALUES (?, ?, ?)',
          [cat.value, cat.label, i]
        );
      }
      
      await connection.commit();
      
      clearCache('/api/materials');
      
      res.json({ code: 200, message: 'success', data: categories });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

app.get('/api/materials', cacheMiddleware(900), async (req, res) => {
  try {
    const { category, keyword } = req.query;
    let sql = 'SELECT * FROM materials';
    const params = [];
    const conditions = [];

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }
    if (keyword) {
      conditions.push('(name LIKE ? OR id LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(sql, params);
    
    // 将数据库字段转换为驼峰命名
    const formattedRows = rows.map(row => ({
      id: row.id,
      name: row.name,
      category: row.category,
      unit: row.unit,
      purchasePrice: parseFloat(row.purchase_price) || 0,
      yieldRate: row.yield_rate || 100,
      supplier: row.supplier || '',
      remark: row.remark || '',
      bulkPurchasePrice: parseFloat(row.bulk_purchase_price) || 0,
      bulkQuantity: parseFloat(row.bulk_quantity) || 0,
      bulkUnit: row.bulk_unit || '件',
      priceCalcMode: row.price_calc_mode || 'auto',
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
    
    res.json({ code: 200, message: 'success', data: formattedRows });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取单个原料
app.get('/api/materials/:id', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM materials WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ code: 404, message: '原料不存在' });
    }
    
    const row = rows[0];
    // 将数据库字段转换为驼峰命名
    const formattedRow = {
      id: row.id,
      name: row.name,
      category: row.category,
      unit: row.unit,
      purchasePrice: parseFloat(row.purchase_price) || 0,
      yieldRate: row.yield_rate || 100,
      supplier: row.supplier || '',
      remark: row.remark || '',
      bulkPurchasePrice: parseFloat(row.bulk_purchase_price) || 0,
      bulkQuantity: parseFloat(row.bulk_quantity) || 0,
      bulkUnit: row.bulk_unit || '件',
      priceCalcMode: row.price_calc_mode || 'auto',
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
    
    res.json({ code: 200, message: 'success', data: formattedRow });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 创建原料
app.post('/api/materials', async (req, res) => {
  try {
    const { 
      id, name, category, unit, purchasePrice, yieldRate, supplier, remark,
      bulkPurchasePrice, bulkQuantity, bulkUnit, priceCalcMode
    } = req.body;
    const now = Date.now();
    
    // 根据计算模式处理采购单价
    let finalPurchasePrice = purchasePrice || 0;
    const calcMode = priceCalcMode || 'auto';
    
    if (calcMode === 'auto' && bulkPurchasePrice && bulkQuantity) {
      finalPurchasePrice = Number((bulkPurchasePrice / bulkQuantity).toFixed(4));
    }
    
    await pool.execute(
      'INSERT INTO materials (id, name, category, unit, purchase_price, yield_rate, supplier, remark, bulk_purchase_price, bulk_quantity, bulk_unit, price_calc_mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id, name, category, unit, 
        finalPurchasePrice, 
        yieldRate || 100, 
        supplier || '', 
        remark || '',
        bulkPurchasePrice || 0,
        bulkQuantity || 0,
        bulkUnit || '件',
        calcMode,
        now, now
      ]
    );
    
    res.json({ 
      code: 200, 
      message: 'success', 
      data: { 
        id, name, category, unit, 
        purchasePrice: finalPurchasePrice, 
        yieldRate, supplier, remark,
        bulkPurchasePrice: bulkPurchasePrice || 0,
        bulkQuantity: bulkQuantity || 0,
        bulkUnit: bulkUnit || '件',
        priceCalcMode: calcMode,
        createdAt: now, 
        updatedAt: now 
      } 
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 更新原料
app.put('/api/materials/:id', async (req, res) => {
  try {
    const { 
      name, category, unit, purchasePrice, yieldRate, supplier, remark,
      bulkPurchasePrice, bulkQuantity, bulkUnit, priceCalcMode
    } = req.body;
    const now = Date.now();
    
    // 先获取现有数据
    const [existing] = await pool.query('SELECT * FROM materials WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ code: 404, message: '原料不存在' });
    }
    
    const current = existing[0];
    
    // 确定新的计算模式
    const newCalcMode = priceCalcMode !== undefined ? priceCalcMode : (current.price_calc_mode || 'auto');
    
    // 处理新字段
    const newBulkPurchasePrice = bulkPurchasePrice !== undefined ? bulkPurchasePrice : (current.bulk_purchase_price || 0);
    const newBulkQuantity = bulkQuantity !== undefined ? bulkQuantity : (current.bulk_quantity || 0);
    const newBulkUnit = bulkUnit !== undefined ? bulkUnit : (current.bulk_unit || '件');
    
    // 根据计算模式处理采购单价
    let newPurchasePrice = purchasePrice !== undefined ? purchasePrice : current.purchase_price;
    if (newCalcMode === 'auto' && (bulkPurchasePrice !== undefined || bulkQuantity !== undefined)) {
      if (newBulkQuantity > 0) {
        newPurchasePrice = Number((newBulkPurchasePrice / newBulkQuantity).toFixed(4));
      }
    }
    
    await pool.query(
      'UPDATE materials SET name = ?, category = ?, unit = ?, purchase_price = ?, yield_rate = ?, supplier = ?, remark = ?, bulk_purchase_price = ?, bulk_quantity = ?, bulk_unit = ?, price_calc_mode = ?, updated_at = ? WHERE id = ?',
      [
        name !== undefined ? name : current.name,
        category !== undefined ? category : current.category,
        unit !== undefined ? unit : current.unit,
        newPurchasePrice,
        yieldRate !== undefined ? yieldRate : current.yield_rate,
        supplier !== undefined ? supplier : current.supplier,
        remark !== undefined ? remark : current.remark,
        newBulkPurchasePrice,
        newBulkQuantity,
        newBulkUnit,
        newCalcMode,
        now,
        req.params.id
      ]
    );
    
    // 清除相关缓存
    clearCache('/api/materials');
    clearCache('/api/products');
    
    // 同步更新所有关联产品的成本
    let updatedProducts = 0;
    let updatedDouyinPackages = 0;
    // 当采购单价、整件采购价或整件数量变化时，触发成本联动更新
    const hasPriceChange = purchasePrice !== undefined ||
                           bulkPurchasePrice !== undefined ||
                           bulkQuantity !== undefined;

    if (hasPriceChange) {
      // 查找所有使用这个原料的产品
      const [productMaterials] = await pool.query(
        'SELECT product_id FROM product_materials WHERE material_id = ? AND is_cost_reference = 1',
        [req.params.id]
      );
      
      for (const pm of productMaterials) {
        // 重新计算产品单位成本
        const [materials] = await pool.query(
          'SELECT m.purchase_price, pm.net_quantity, pm.is_cost_reference FROM product_materials pm JOIN materials m ON pm.material_id = m.id WHERE pm.product_id = ?',
          [pm.product_id]
        );
        
        let newUnitCost = 0;
        for (const m of materials) {
          if (m.is_cost_reference) {
            newUnitCost += parseFloat(m.purchase_price) * parseFloat(m.net_quantity);
          }
        }
        
        // 更新产品单位成本
        await pool.query(
          'UPDATE products SET unit_cost = ?, updated_at = ? WHERE id = ?',
          [newUnitCost, now, pm.product_id]
        );
        updatedProducts++;
        
        // 同步更新抖音套餐中关联该产品的成本
        // 查询所有抖音套餐，在代码中过滤（JSON字段的LIKE查询不可靠）
        const [allPackagesForProduct] = await pool.query('SELECT id, linked_products FROM douyin_packages');
        const douyinPackagesForProduct = allPackagesForProduct.filter(pkg => {
          const linkedProducts = parseLinkedProducts(pkg.linked_products);
          return linkedProducts.some(lp => lp.productId === pm.product_id);
        });

        for (const pkg of douyinPackagesForProduct) {
          let linkedProducts = parseLinkedProducts(pkg.linked_products);
          let updated = false;

          linkedProducts = linkedProducts.map(lp => {
            if (lp.productId === pm.product_id) {
              updated = true;
              return { ...lp, unitCost: newUnitCost };
            }
            return lp;
          });

          if (updated) {
            await pool.query(
              'UPDATE douyin_packages SET linked_products = ?, updated_at = ? WHERE id = ?',
              [JSON.stringify(linkedProducts), now, pkg.id]
            );
            updatedDouyinPackages++;
          }
        }
      }
    }

    res.json({
      code: 200,
      message: updatedProducts > 0
        ? `修改成功，已同步更新${updatedProducts}个关联产品成本，${updatedDouyinPackages}个抖音套餐`
        : '修改成功',
      data: { 
        id: req.params.id, 
        name: name !== undefined ? name : current.name, 
        category: category !== undefined ? category : current.category,
        unit: unit !== undefined ? unit : current.unit,
        purchasePrice: newPurchasePrice, 
        yieldRate: yieldRate !== undefined ? yieldRate : current.yield_rate,
        supplier: supplier !== undefined ? supplier : current.supplier,
        remark: remark !== undefined ? remark : current.remark,
        bulkPurchasePrice: newBulkPurchasePrice,
        bulkQuantity: newBulkQuantity,
        bulkUnit: newBulkUnit,
        priceCalcMode: newCalcMode,
        updatedAt: now,
        updatedProducts
      } 
    });
  } catch (error) {
    console.error('更新原料失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取原料价格变更历史
app.get('/api/materials/:id/price-history', async (req, res) => {
  try {
    const { page = 1, pageSize = 10 } = req.query;
    const materialId = req.params.id;
    
    // 从操作日志中查询该原料的更新记录（包含价格变更）
    const [rows] = await pool.query(
      `SELECT * FROM operation_logs 
       WHERE target_type = 'material' 
       AND target_id = ? 
       AND type = 'update'
       ORDER BY timestamp DESC 
       LIMIT ? OFFSET ?`,
      [materialId, parseInt(pageSize), (parseInt(page) - 1) * parseInt(pageSize)]
    );
    
    // 调试：打印原始数据
    console.log('价格历史查询结果:', rows.length, '条记录');
    if (rows.length > 0) {
      console.log('第一条记录 details:', rows[0].details);
      console.log('第一条记录 details 类型:', typeof rows[0].details);
    }
    
    // 格式化数据，只返回有价格变更的记录
    const historyList = rows.map(log => {
      // 解析 details 字段（可能是字符串或对象）
      let details = {};
      try {
        if (typeof log.details === 'string') {
          details = JSON.parse(log.details);
        } else if (typeof log.details === 'object' && log.details !== null) {
          details = log.details;
        }
      } catch (e) {
        console.log('解析 details 失败:', log.details);
        details = {};
      }
      
      const item = {
        id: log.id,
        materialId: log.target_id,
        timestamp: log.timestamp,
        operator: log.operator,
        oldPrice: details.oldPrice,
        newPrice: details.newPrice,
        oldBulkPurchasePrice: details.oldBulkPurchasePrice,
        newBulkPurchasePrice: details.newBulkPurchasePrice,
        bulkQuantity: details.bulkQuantity || 1,
        reason: details.reason || '价格调整',
        // 标记是否有价格信息
        hasPriceInfo: details.newPrice !== undefined || details.oldPrice !== undefined
      };
      
      console.log('格式化后的记录:', item);
      return item;
    }).filter(item => item.hasPriceInfo); // 只保留有价格信息的记录
    
    console.log('过滤后有价格信息的记录:', historyList.length, '条');
    
    // 获取总数（估算）
    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM operation_logs 
       WHERE target_type = 'material' 
       AND target_id = ? 
       AND type = 'update'`,
      [materialId]
    );
    
    res.json({
      code: 200,
      message: 'success',
      data: {
        list: historyList,
        total: countResult[0].total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    console.error('获取价格历史失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 删除原料
app.delete('/api/materials/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM materials WHERE id = ?', [req.params.id]);
    
    // 清除相关缓存
    clearCache('/api/materials');
    clearCache('/api/products');
    
    res.json({ code: 200, message: 'success', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 批量更新价格
app.post('/api/materials/batch-update-price', async (req, res) => {
  try {
    const { category, rate } = req.body;
    await pool.execute(
      'UPDATE materials SET purchase_price = purchase_price * (1 + ? / 100), updated_at = ? WHERE category = ?',
      [rate, Date.now(), category]
    );
    
    // 清除相关缓存
    clearCache('/api/materials');
    clearCache('/api/products');
    
    res.json({ code: 200, message: 'success', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 批量修改原料分类
app.post('/api/materials/batch-update-category', async (req, res) => {
  try {
    const { ids, category } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ code: 400, message: '请提供要修改的原料ID列表' });
    }

    if (!category) {
      return res.status(400).json({ code: 400, message: '请提供目标分类' });
    }

    // 验证分类是否有效（从数据库获取有效分类列表）
    const [categoryRows] = await pool.execute('SELECT category_value FROM material_categories');
    const validCategories = categoryRows.map(row => row.category_value);
    
    // 如果没有配置分类表，使用默认分类
    if (validCategories.length === 0) {
      validCategories.push('meat', 'vegetable', 'seasoning', 'packaging', 'other');
    }
    
    if (!validCategories.includes(category)) {
      return res.status(400).json({ code: 400, message: '无效的分类' });
    }

    // 批量更新
    const now = Date.now();
    const placeholders = ids.map(() => '?').join(',');
    await pool.execute(
      `UPDATE materials SET category = ?, updated_at = ? WHERE id IN (${placeholders})`,
      [category, now, ...ids]
    );

    // 清除相关缓存
    clearCache('/api/materials');
    clearCache('/api/products');

    res.json({
      code: 200,
      message: 'success',
      data: {
        updated: ids.length,
        ids: ids,
        category: category
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});



// 计算采购单价
app.post('/api/materials/calculate-price', async (req, res) => {
  try {
    const { bulkPurchasePrice, bulkQuantity, bulkUnit, unit } = req.body;
    
    if (!bulkQuantity || bulkQuantity <= 0) {
      return res.status(400).json({ code: 400, message: '整件数量必须大于0' });
    }
    
    const purchasePrice = Number((bulkPurchasePrice / bulkQuantity).toFixed(4));
    const formula = `${parseFloat(bulkPurchasePrice || 0).toFixed(2)}元/${bulkUnit || '件'} ÷ ${bulkQuantity}${unit || '个'} = ${purchasePrice.toFixed(4)}元/${unit || '个'}`;
    
    res.json({ 
      code: 200, 
      message: 'success', 
      data: { 
        purchasePrice,
        bulkPurchasePrice: parseFloat(bulkPurchasePrice || 0),
        bulkQuantity: parseFloat(bulkQuantity || 0),
        bulkUnit: bulkUnit || '件',
        unit: unit || '个',
        formula
      } 
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// ==================== 产品配方 API ====================

// 获取产品列表 - 缓存15分钟
app.get('/api/products', cacheMiddleware(900), async (req, res) => {
  try {
    const { category, keyword, isActive } = req.query;
    let sql = 'SELECT * FROM products';
    const params = [];
    const conditions = [];

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }
    if (isActive !== undefined) {
      conditions.push('is_active = ?');
      params.push(isActive === 'true' ? 1 : 0);
    }
    if (keyword) {
      conditions.push('name LIKE ?');
      params.push(`%${keyword}%`);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(sql, params);
    
    // 将数据库字段转换为驼峰命名
    const formattedProducts = rows.map(product => ({
      id: product.id,
      name: product.name,
      category: product.category,
      unitCost: parseFloat(product.unit_cost) || 0,
      isActive: product.is_active,
      createdAt: product.created_at,
      updatedAt: product.updated_at
    }));
    
    // 获取每个产品的配方明细
    for (const product of formattedProducts) {
      const [materials] = await pool.query(
        'SELECT * FROM product_materials WHERE product_id = ?',
        [product.id]
      );
      // 将数据库字段名转换为驼峰命名
      product.materials = materials.map(m => ({
        materialId: m.material_id,
        materialName: m.material_name,
        netQuantity: m.net_quantity,
        grossQuantity: m.gross_quantity,
        isCostReference: m.is_cost_reference === 1 || m.is_cost_reference === true || m.is_cost_reference === 'true'
      }));
    }
    
    res.json({ code: 200, message: 'success', data: formattedProducts });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取单个产品
app.get('/api/products/:id', async (req, res) => {
  try {
    const [products] = await pool.execute('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (products.length === 0) {
      return res.status(404).json({ code: 404, message: '产品不存在' });
    }
    
    const product = products[0];
    const [materials] = await pool.execute(
      'SELECT * FROM product_materials WHERE product_id = ?',
      [product.id]
    );
    product.materials = materials;
    
    res.json({ code: 200, message: 'success', data: product });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 创建产品
app.post('/api/products', async (req, res) => {
  try {
    const { id, name, category, materials, isActive } = req.body;
    const now = Date.now();
    
    // 计算单位成本
    let unitCost = 0;
    if (materials && materials.length > 0) {
      for (const m of materials) {
        const [rows] = await pool.execute('SELECT purchase_price FROM materials WHERE id = ?', [m.materialId]);
        if (rows.length > 0 && m.isCostReference) {
          unitCost += parseFloat(rows[0].purchase_price) * parseFloat(m.netQuantity);
        }
      }
    }
    
    await pool.execute(
      'INSERT INTO products (id, name, category, unit_cost, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, name, category, unitCost, isActive !== false, now, now]
    );
    
    // 插入配方明细
    if (materials && materials.length > 0) {
      for (const m of materials) {
        // isCostReference 默认为 true，只有明确为 false 时才为 false
        const isCostRef = m.isCostReference !== false && m.isCostReference !== 'false' && m.isCostReference !== 0;
        await pool.execute(
          'INSERT INTO product_materials (product_id, material_id, material_name, net_quantity, gross_quantity, is_cost_reference) VALUES (?, ?, ?, ?, ?, ?)',
          [id, m.materialId, m.materialName, m.netQuantity, m.grossQuantity, isCostRef]
        );
      }
    }

    res.json({ code: 200, message: 'success', data: { id, name, category, unitCost, isActive, createdAt: now, updatedAt: now } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 更新产品
app.put('/api/products/:id', async (req, res) => {
  try {
    const { name, category, materials, isActive } = req.body;
    const now = Date.now();

    // 先获取现有产品数据
    const [existing] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ code: 404, message: '产品不存在' });
    }
    const current = existing[0];

    // 重新计算单位成本
    let unitCost = 0;
    if (materials && materials.length > 0) {
      for (const m of materials) {
        const [rows] = await pool.query('SELECT purchase_price FROM materials WHERE id = ?', [m.materialId]);
        if (rows.length > 0 && m.isCostReference) {
          unitCost += parseFloat(rows[0].purchase_price) * parseFloat(m.netQuantity);
        }
      }

      // 删除旧配方，插入新配方
      await pool.query('DELETE FROM product_materials WHERE product_id = ?', [req.params.id]);
      for (const m of materials) {
        // isCostReference 默认为 true，只有明确为 false 时才为 false
        const isCostRef = m.isCostReference !== false && m.isCostReference !== 'false' && m.isCostReference !== 0;
        await pool.query(
          'INSERT INTO product_materials (product_id, material_id, material_name, net_quantity, gross_quantity, is_cost_reference) VALUES (?, ?, ?, ?, ?, ?)',
          [req.params.id, m.materialId, m.materialName, m.netQuantity, m.grossQuantity, isCostRef]
        );
      }
    }

    await pool.query(
      'UPDATE products SET name = ?, category = ?, unit_cost = ?, is_active = ?, updated_at = ? WHERE id = ?',
      [
        name !== undefined ? name : current.name,
        category !== undefined ? category : current.category,
        unitCost,
        isActive !== undefined ? isActive : current.is_active,
        now,
        req.params.id
      ]
    );

    // 同步更新抖音套餐中关联该产品的成本
    let updatedDouyinPackages = 0;

    // 先查询所有抖音套餐（因为JSON字段的LIKE查询可能不工作）
    const [allPackages] = await pool.query('SELECT id, linked_products FROM douyin_packages');

    // 在代码中过滤包含该产品的套餐
    const douyinPackages = allPackages.filter(pkg => {
      const linkedProducts = parseLinkedProducts(pkg.linked_products);
      return linkedProducts.some(lp => lp.productId === req.params.id);
    });

    for (const pkg of douyinPackages) {
      let linkedProducts = parseLinkedProducts(pkg.linked_products);
      let updated = false;

      linkedProducts = linkedProducts.map(lp => {
        if (lp.productId === req.params.id) {
          updated = true;
          return { ...lp, unitCost: unitCost };
        }
        return lp;
      });

      if (updated) {
        await pool.query(
          'UPDATE douyin_packages SET linked_products = ?, updated_at = ? WHERE id = ?',
          [JSON.stringify(linkedProducts), now, pkg.id]
        );
        updatedDouyinPackages++;
      }
    }

    // 清除产品列表缓存
    clearCache('/api/products');
    clearCache('/api/douyin');

    res.json({
      code: 200,
      message: updatedDouyinPackages > 0
        ? `success，已同步更新${updatedDouyinPackages}个抖音套餐`
        : 'success',
      data: { id: req.params.id, name: name || current.name, unitCost, updatedAt: now, updatedDouyinPackages }
    });
  } catch (error) {
    console.error('更新产品失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 删除产品
app.delete('/api/products/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM product_materials WHERE product_id = ?', [req.params.id]);
    await pool.execute('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ code: 200, message: 'success', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 复制产品
app.post('/api/products/:id/copy', async (req, res) => {
  try {
    const { newName } = req.body;
    
    const [products] = await pool.execute('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (products.length === 0) {
      return res.status(404).json({ code: 404, message: '源产品不存在' });
    }
    
    const sourceProduct = products[0];
    const newId = `COPY_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const now = Date.now();
    
    await pool.execute(
      'INSERT INTO products (id, name, category, unit_cost, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [newId, newName || `${sourceProduct.name}_副本`, sourceProduct.category, sourceProduct.unit_cost, true, now, now]
    );
    
    // 复制配方
    const [materials] = await pool.execute('SELECT * FROM product_materials WHERE product_id = ?', [req.params.id]);
    for (const m of materials) {
      // 确保 is_cost_reference 正确转换
      const isCostRef = m.is_cost_reference === 1 || m.is_cost_reference === true || m.is_cost_reference === 'true';
      await pool.execute(
        'INSERT INTO product_materials (product_id, material_id, material_name, net_quantity, gross_quantity, is_cost_reference) VALUES (?, ?, ?, ?, ?, ?)',
        [newId, m.material_id, m.material_name, m.net_quantity, m.gross_quantity, isCostRef]
      );
    }
    
    res.json({ code: 200, message: 'success', data: { id: newId, name: newName || `${sourceProduct.name}_副本` } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// ==================== 抖音团购 API ====================

// 获取抖音套餐列表 - 缓存15分钟
app.get('/api/douyin/packages', cacheMiddleware(900), async (req, res) => {
  try {
    const { keyword, status, channel, minPrice, maxPrice, page = 1, pageSize = 20 } = req.query;
    console.log('抖音套餐查询参数:', { keyword, status, channel, minPrice, maxPrice, page, pageSize });
    
    let sql = 'SELECT * FROM douyin_packages';
    const params = [];
    const conditions = [];

    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }
    if (channel) {
      conditions.push('channel = ?');
      params.push(channel);
    }
    if (minPrice && !isNaN(parseFloat(minPrice))) {
      conditions.push('sale_price >= ?');
      params.push(parseFloat(minPrice));
    }
    if (maxPrice && !isNaN(parseFloat(maxPrice))) {
      conditions.push('sale_price <= ?');
      params.push(parseFloat(maxPrice));
    }
    if (keyword) {
      conditions.push('(name LIKE ? OR id LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    console.log('countSql参数:', params);
    
    // 先查询总数（不带分页参数）
    let countSql = 'SELECT COUNT(*) as total FROM douyin_packages';
    if (conditions.length > 0) {
      countSql += ' WHERE ' + conditions.join(' AND ');
    }
    const [countResult] = await pool.query(countSql, [...params]);
    
    // 再查询分页数据
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    const limit = parseInt(pageSize) || 20;
    const offset = (parseInt(page) - 1) * limit || 0;
    const queryParams = [...params, limit, offset];

    console.log('最终sql参数:', queryParams);
    console.log('SQL:', sql);
    
    const [rows] = await pool.query(sql, queryParams);
    
    // 将数据库字段转换为驼峰命名
    const formattedRows = rows.map(row => ({
      id: row.id,
      name: row.name,
      platformCouponId: row.platform_coupon_id,
      salePrice: parseFloat(row.sale_price) || 0,
      originalPrice: parseFloat(row.original_price) || 0,
      promotionalPrice: parseFloat(row.promotional_price) || 0,
      stock: row.stock,
      channel: row.channel,
      saleStartTime: row.sale_start_time,
      saleEndTime: row.sale_end_time,
      status: row.status,
      merchantId: row.merchant_id,
      merchantName: row.merchant_name,
      type: row.type,
      storeCount: row.store_count,
      couponType: row.coupon_type,
      availableDays: row.available_days,
      unavailableDays: row.unavailable_days,
      availableHours: row.available_hours,
      linkedProducts: (() => {
        try {
          if (!row.linked_products || row.linked_products === 'null' || row.linked_products === '') {
            return [];
          }
          if (typeof row.linked_products === 'string') {
            return JSON.parse(row.linked_products);
          }
          return row.linked_products;
        } catch (e) {
          return [];
        }
      })(),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
    
    res.json({
      code: 200,
      message: 'success',
      data: {
        list: formattedRows,
        total: countResult[0].total,
        page: parseInt(page) || 1,
        pageSize: limit
      }
    });
  } catch (error) {
    console.error('获取抖音套餐失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取单个抖音套餐
app.get('/api/douyin/packages/:id', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM douyin_packages WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ code: 404, message: '套餐不存在' });
    }
    const row = rows[0];
    const formattedData = {
      id: row.id,
      name: row.name,
      platformCouponId: row.platform_coupon_id,
      salePrice: parseFloat(row.sale_price) || 0,
      originalPrice: parseFloat(row.original_price) || 0,
      promotionalPrice: parseFloat(row.promotional_price) || 0,
      stock: row.stock,
      channel: row.channel,
      saleStartTime: row.sale_start_time,
      saleEndTime: row.sale_end_time,
      status: row.status,
      merchantId: row.merchant_id,
      merchantName: row.merchant_name,
      type: row.type,
      storeCount: row.store_count,
      couponType: row.coupon_type,
      availableDays: row.available_days,
      unavailableDays: row.unavailable_days,
      availableHours: row.available_hours,
      linkedProducts: row.linked_products ? JSON.parse(row.linked_products) : [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
    res.json({ code: 200, message: 'success', data: formattedData });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 创建抖音套餐
app.post('/api/douyin/packages', async (req, res) => {
  try {
    const { id, name, platformCouponId, salePrice, originalPrice, promotionalPrice, stock, channel, saleStartTime, saleEndTime, status, merchantId, merchantName, type, storeCount, couponType, availableDays, unavailableDays, availableHours, linkedProducts } = req.body;
    const now = Date.now();
    
    await pool.execute(
      `INSERT INTO douyin_packages (id, name, platform_coupon_id, sale_price, original_price, promotional_price, stock, channel, sale_start_time, sale_end_time, status, merchant_id, merchant_name, type, store_count, coupon_type, available_days, unavailable_days, available_hours, linked_products, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name, platformCouponId, salePrice, originalPrice, promotionalPrice, stock, channel, saleStartTime, saleEndTime, status, merchantId, merchantName, type, storeCount, couponType, availableDays, unavailableDays, availableHours, JSON.stringify(linkedProducts || []), now, now]
    );
    
    // 清除抖音套餐列表缓存
    clearCache('/api/douyin/packages');
    
    res.json({ code: 200, message: 'success', data: { id, name, salePrice, status } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 更新抖音套餐
app.put('/api/douyin/packages/:id', async (req, res) => {
  try {
    const {
      name,
      status,
      channel,
      salePrice,
      originalPrice,
      promotionalPrice,
      saleStartTime,
      saleEndTime,
      availableDays,
      unavailableDays,
      availableHours,
      linkedProducts
    } = req.body;
    
    const now = Date.now();
    
    const [packages] = await pool.execute('SELECT * FROM douyin_packages WHERE id = ?', [req.params.id]);
    if (packages.length === 0) {
      return res.status(404).json({ code: 404, message: '套餐不存在' });
    }
    
    const currentPackage = packages[0];
    
    const updates = {
      name: name !== undefined ? name : currentPackage.name,
      status: status !== undefined ? status : currentPackage.status,
      channel: channel !== undefined ? channel : currentPackage.channel,
      sale_price: salePrice !== undefined ? salePrice : currentPackage.sale_price,
      original_price: originalPrice !== undefined ? originalPrice : currentPackage.original_price,
      promotional_price: promotionalPrice !== undefined ? promotionalPrice : currentPackage.promotional_price,
      sale_start_time: saleStartTime !== undefined ? saleStartTime : currentPackage.sale_start_time,
      sale_end_time: saleEndTime !== undefined ? saleEndTime : currentPackage.sale_end_time,
      available_days: availableDays !== undefined ? availableDays : currentPackage.available_days,
      unavailable_days: unavailableDays !== undefined ? unavailableDays : currentPackage.unavailable_days,
      available_hours: availableHours !== undefined ? availableHours : currentPackage.available_hours,
      linked_products: linkedProducts !== undefined ? JSON.stringify(linkedProducts) : currentPackage.linked_products,
      updated_at: now
    };
    
    await pool.execute(
      `UPDATE douyin_packages SET 
        name = ?, status = ?, channel = ?, 
        sale_price = ?, original_price = ?, promotional_price = ?,
        sale_start_time = ?, sale_end_time = ?,
        available_days = ?, unavailable_days = ?, available_hours = ?,
        linked_products = ?, updated_at = ?
       WHERE id = ?`,
      [
        updates.name, updates.status, updates.channel,
        updates.sale_price, updates.original_price, updates.promotional_price,
        updates.sale_start_time, updates.sale_end_time,
        updates.available_days, updates.unavailable_days, updates.available_hours,
        updates.linked_products, updates.updated_at,
        req.params.id
      ]
    );
    
    // 清除抖音套餐列表缓存
    clearCache('/api/douyin/packages');
    
    res.json({ 
      code: 200, 
      message: 'success', 
      data: { 
        id: req.params.id,
        name: updates.name,
        status: updates.status,
        channel: updates.channel,
        salePrice: updates.sale_price,
        originalPrice: updates.original_price,
        promotionalPrice: updates.promotional_price,
        saleStartTime: updates.sale_start_time,
        saleEndTime: updates.sale_end_time,
        availableDays: updates.available_days,
        unavailableDays: updates.unavailable_days,
        availableHours: updates.available_hours,
        linkedProducts: linkedProducts !== undefined ? linkedProducts : JSON.parse(currentPackage.linked_products || '[]')
      } 
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 删除抖音套餐
app.delete('/api/douyin/packages/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM douyin_packages WHERE id = ?', [req.params.id]);
    res.json({ code: 200, message: 'success', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 关联本地产品
app.post('/api/douyin/packages/:id/link-product', async (req, res) => {
  try {
    const { productId, productName, quantity, unitCost } = req.body;
    
    const [packages] = await pool.execute('SELECT linked_products FROM douyin_packages WHERE id = ?', [req.params.id]);
    if (packages.length === 0) {
      return res.status(404).json({ code: 404, message: '套餐不存在' });
    }
    
    let linkedProducts = JSON.parse(packages[0].linked_products || '[]');
    const existingIndex = linkedProducts.findIndex(p => p.productId === productId);
    
    if (existingIndex > -1) {
      linkedProducts[existingIndex] = { productId, productName, quantity, unitCost };
    } else {
      linkedProducts.push({ productId, productName, quantity, unitCost });
    }
    
    await pool.execute(
      'UPDATE douyin_packages SET linked_products = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(linkedProducts), Date.now(), req.params.id]
    );
    
    // 清除抖音套餐列表缓存
    clearCache('/api/douyin/packages');
    
    res.json({ code: 200, message: 'success', data: { linkedProducts } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 移除关联产品
app.delete('/api/douyin/packages/:id/link-product/:productId', async (req, res) => {
  try {
    const [packages] = await pool.execute('SELECT linked_products FROM douyin_packages WHERE id = ?', [req.params.id]);
    if (packages.length === 0) {
      return res.status(404).json({ code: 404, message: '套餐不存在' });
    }
    
    let linkedProducts = JSON.parse(packages[0].linked_products || '[]');
    linkedProducts = linkedProducts.filter(p => p.productId !== req.params.productId);
    
    await pool.execute(
      'UPDATE douyin_packages SET linked_products = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(linkedProducts), Date.now(), req.params.id]
    );
    
    // 清除抖音套餐列表缓存
    clearCache('/api/douyin/packages');
    
    res.json({ code: 200, message: 'success', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 批量更新关联产品
app.put('/api/douyin/packages/:id/link-products', async (req, res) => {
  try {
    const { linkedProducts } = req.body;
    
    if (!Array.isArray(linkedProducts)) {
      return res.status(400).json({ code: 400, message: '关联产品必须是数组格式' });
    }
    
    const [packages] = await pool.execute('SELECT * FROM douyin_packages WHERE id = ?', [req.params.id]);
    if (packages.length === 0) {
      return res.status(404).json({ code: 404, message: '套餐不存在' });
    }
    
    await pool.execute(
      'UPDATE douyin_packages SET linked_products = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(linkedProducts), Date.now(), req.params.id]
    );
    
    res.json({ 
      code: 200, 
      message: 'success', 
      data: { linkedProducts } 
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 计算套餐成本
app.get('/api/douyin/packages/:id/cost', async (req, res) => {
  try {
    const [packages] = await pool.execute('SELECT sale_price, linked_products FROM douyin_packages WHERE id = ?', [req.params.id]);
    if (packages.length === 0) {
      return res.status(404).json({ code: 404, message: '套餐不存在' });
    }
    
    const pkg = packages[0];
    const linkedProducts = JSON.parse(pkg.linked_products || '[]');
    const cost = linkedProducts.reduce((sum, p) => sum + (p.unitCost * p.quantity), 0);
    const profit = pkg.sale_price - cost;
    const profitRate = pkg.sale_price > 0 ? (profit / pkg.sale_price) * 100 : 0;
    
    res.json({ code: 200, message: 'success', data: { cost, profit, profitRate } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取抖音套餐统计
app.get('/api/douyin/packages/statistics', async (req, res) => {
  try {
    const [totalResult] = await pool.execute('SELECT COUNT(*) as total FROM douyin_packages');
    const [onlineResult] = await pool.execute('SELECT COUNT(*) as count FROM douyin_packages WHERE status = ?', ['在线']);
    const [offlineResult] = await pool.execute('SELECT COUNT(*) as count FROM douyin_packages WHERE status = ?', ['下线']);
    const [liveResult] = await pool.execute('SELECT COUNT(*) as count FROM douyin_packages WHERE channel = ?', ['仅直播间展示']);
    const [onlineSaleResult] = await pool.execute('SELECT COUNT(*) as count FROM douyin_packages WHERE channel = ?', ['仅线上售卖']);
    const [allChannelResult] = await pool.execute('SELECT COUNT(*) as count FROM douyin_packages WHERE channel = ?', ['全渠道']);
    
    res.json({
      code: 200,
      message: 'success',
      data: {
        total: totalResult[0].total,
        online: onlineResult[0].count,
        offline: offlineResult[0].count,
        byChannel: {
          live: liveResult[0].count,
          online: onlineSaleResult[0].count,
          all: allChannelResult[0].count
        }
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// ==================== 测算记录 API ====================

// 获取测算记录列表
app.get('/api/calculations', async (req, res) => {
  try {
    const { type, keyword, startDate, endDate, isFavorite, page = 1, pageSize = 20 } = req.query;
    console.log('测算记录查询参数:', { type, keyword, startDate, endDate, isFavorite, page, pageSize });
    
    let sql = 'SELECT * FROM calculation_records';
    const params = [];
    const conditions = [];

    if (type) {
      conditions.push('type = ?');
      params.push(type);
    }
    if (isFavorite !== undefined && isFavorite !== '' && isFavorite !== 'false') {
      conditions.push('is_favorite = ?');
      params.push(isFavorite === 'true' ? 1 : 0);
    }
    if (startDate) {
      conditions.push('created_at >= ?');
      params.push(parseInt(startDate));
    }
    if (endDate) {
      conditions.push('created_at <= ?');
      params.push(parseInt(endDate));
    }
    if (keyword) {
      conditions.push('name LIKE ?');
      params.push(`%${keyword}%`);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    console.log('countSql参数:', params);
    
    // 先查询总数（不带分页参数）
    let countSql = 'SELECT COUNT(*) as total FROM calculation_records';
    if (conditions.length > 0) {
      countSql += ' WHERE ' + conditions.join(' AND ');
    }
    const [countResult] = await pool.query(countSql, [...params]);
    
    // 再查询分页数据
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    const limit = parseInt(pageSize) || 20;
    const offset = (parseInt(page) - 1) * limit || 0;
    const queryParams = [...params, limit, offset];

    console.log('最终sql参数:', queryParams);
    console.log('SQL:', sql);
    
    const [rows] = await pool.query(sql, queryParams);
    
    res.json({
      code: 200,
      message: 'success',
      data: {
        list: rows,
        total: countResult[0].total,
        page: parseInt(page) || 1,
        pageSize: limit
      }
    });
  } catch (error) {
    console.error('获取测算记录失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取单个测算记录
app.get('/api/calculations/:id', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM calculation_records WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ code: 404, message: '记录不存在' });
    }
    res.json({ code: 200, message: 'success', data: rows[0] });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 保存测算记录
app.post('/api/calculations', async (req, res) => {
  try {
    const { id, name, type, params, result, notes, tags, isFavorite } = req.body;
    const now = Date.now();

    // 如果没有提供 id，则自动生成
    const recordId = id || `CALC_${now}_${Math.random().toString(36).substr(2, 9)}`;

    // 清理数据，将 null 转换为默认值
    const cleanParams = params || {};
    const cleanResult = result || {};
    const cleanNotes = notes || '';
    const cleanTags = tags || [];
    const cleanIsFavorite = isFavorite === true ? 1 : 0;

    await pool.execute(
      'INSERT INTO calculation_records (id, name, type, params, result, notes, tags, is_favorite, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [recordId, name, type, JSON.stringify(cleanParams), JSON.stringify(cleanResult), cleanNotes, JSON.stringify(cleanTags), cleanIsFavorite, now, now]
    );

    res.json({
      code: 200,
      message: 'success',
      data: {
        id: recordId,
        name,
        type,
        params: cleanParams,
        result: cleanResult,
        notes: cleanNotes,
        tags: cleanTags,
        isFavorite: cleanIsFavorite === 1,
        createdAt: now,
        updatedAt: now
      }
    });
  } catch (error) {
    console.error('保存测算记录失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 更新测算记录
app.put('/api/calculations/:id', async (req, res) => {
  try {
    const { name, notes, tags, isFavorite } = req.body;
    const now = Date.now();
    
    await pool.execute(
      'UPDATE calculation_records SET name = ?, notes = ?, tags = ?, is_favorite = ?, updated_at = ? WHERE id = ?',
      [name, notes, JSON.stringify(tags), isFavorite, now, req.params.id]
    );
    
    res.json({ code: 200, message: 'success', data: { id: req.params.id, name, isFavorite } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 删除测算记录
app.delete('/api/calculations/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM calculation_records WHERE id = ?', [req.params.id]);
    res.json({ code: 200, message: 'success', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 切换收藏状态
app.put('/api/calculations/:id/favorite', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT is_favorite FROM calculation_records WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ code: 404, message: '记录不存在' });
    }
    
    const newFavorite = !rows[0].is_favorite;
    await pool.execute(
      'UPDATE calculation_records SET is_favorite = ?, updated_at = ? WHERE id = ?',
      [newFavorite, Date.now(), req.params.id]
    );
    
    res.json({ code: 200, message: 'success', data: { id: req.params.id, isFavorite: newFavorite } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取测算统计
app.get('/api/calculations/statistics', async (req, res) => {
  try {
    const [totalResult] = await pool.execute('SELECT COUNT(*) as total FROM calculation_records');
    const [singleResult] = await pool.execute('SELECT COUNT(*) as count FROM calculation_records WHERE type = ?', ['single']);
    const [comboResult] = await pool.execute('SELECT COUNT(*) as count FROM calculation_records WHERE type = ?', ['combo']);
    const [douyinResult] = await pool.execute('SELECT COUNT(*) as count FROM calculation_records WHERE type = ?', ['douyin']);
    const [breakEvenResult] = await pool.execute('SELECT COUNT(*) as count FROM calculation_records WHERE type = ?', ['break_even']);
    const [fixedCostResult] = await pool.execute('SELECT COUNT(*) as count FROM calculation_records WHERE type = ?', ['fixed_cost']);
    const [favoriteResult] = await pool.execute('SELECT COUNT(*) as count FROM calculation_records WHERE is_favorite = ?', [true]);
    
    res.json({
      code: 200,
      message: 'success',
      data: {
        total: totalResult[0].total,
        byType: {
          single: singleResult[0].count,
          combo: comboResult[0].count,
          douyin: douyinResult[0].count,
          break_even: breakEvenResult[0].count,
          fixed_cost: fixedCostResult[0].count
        },
        favorites: favoriteResult[0].count
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 导出测算记录
app.get('/api/calculations/export', async (req, res) => {
  try {
    const { type, startDate, endDate } = req.query;
    let sql = 'SELECT * FROM calculation_records';
    const params = [];
    const conditions = [];

    if (type) {
      conditions.push('type = ?');
      params.push(type);
    }
    if (startDate) {
      conditions.push('created_at >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('created_at <= ?');
      params.push(endDate);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY created_at DESC';

    const [rows] = await pool.execute(sql, params);
    
    // 构建Excel数据
    const exportData = rows.map(row => {
      const params = JSON.parse(row.params || '{}');
      const result = JSON.parse(row.result || '{}');
      return {
        '测算名称': row.name,
        '测算类型': row.type,
        '创建时间': new Date(row.created_at).toLocaleString('zh-CN'),
        '产品名称': params.productName || params.packageName || '-',
        '售价': params.salePrice || 0,
        '成本': result.cost || 0,
        '毛利': result.profit || 0,
        '毛利率(%)': result.profitRate || 0,
        '渠道佣金': result.channelCommission || 0,
        '实际收入': result.actualRevenue || 0,
        '固定成本分摊': result.fixedCostAllocation || 0,
        '盈亏平衡点': result.breakEvenPoint || 0,
        '备注': row.notes || '',
        '收藏': row.is_favorite ? '是' : '否'
      };
    });
    
    // 创建工作簿
    const wb = xlsx.utils.book_new();
    const ws = xlsx.utils.json_to_sheet(exportData);
    xlsx.utils.book_append_sheet(wb, ws, '测算记录');
    
    // 生成文件名
    const fileName = `测算记录_${new Date().toISOString().split('T')[0]}.xlsx`;
    const filePath = path.join(__dirname, 'uploads', fileName);
    
    // 确保uploads目录存在
    if (!fs.existsSync(path.join(__dirname, 'uploads'))) {
      fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
    }
    
    // 写入文件
    xlsx.writeFile(wb, filePath);
    
    // 发送文件
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.sendFile(filePath, (err) => {
      if (err) {
        console.error('发送文件失败:', err);
      }
      // 删除临时文件
      fs.unlink(filePath, () => {});
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// ==================== 日志 API ====================

// 保存操作日志
app.post('/api/logs/operations', async (req, res) => {
  try {
    const { id, timestamp, operator, type, targetType, targetId, targetName, description, details } = req.body;
    
    await pool.execute(
      'INSERT INTO operation_logs (id, timestamp, operator, type, target_type, target_id, target_name, description, details) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, timestamp, operator, type, targetType, targetId || null, targetName || null, description, JSON.stringify(details || {})]
    );
    
    res.json({ code: 200, message: 'success', data: { id } });
  } catch (error) {
    console.error('保存操作日志失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 批量保存操作日志
app.post('/api/logs/operations/batch', async (req, res) => {
  try {
    const { logs } = req.body;
    
    if (!Array.isArray(logs) || logs.length === 0) {
      return res.status(400).json({ code: 400, message: '日志列表不能为空' });
    }
    
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      
      for (const log of logs) {
        await connection.execute(
          'INSERT INTO operation_logs (id, timestamp, operator, type, target_type, target_id, target_name, description, details) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [log.id, log.timestamp, log.operator, log.type, log.targetType, log.targetId || null, log.targetName || null, log.description, JSON.stringify(log.details || {})]
        );
      }
      
      await connection.commit();
      res.json({ code: 200, message: 'success', data: { count: logs.length } });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('批量保存操作日志失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取操作日志
app.get('/api/logs/operations', async (req, res) => {
  try {
    const { type, targetType, keyword } = req.query;
    // 确保 page 和 pageSize 是有效的数字
    let page = parseInt(req.query.page) || 1;
    let pageSize = parseInt(req.query.pageSize) || 20;
    
    // 限制 pageSize 最大为 100
    if (pageSize > 100) pageSize = 100;
    if (pageSize < 1) pageSize = 20;
    if (page < 1) page = 1;
    
    let sql = 'SELECT * FROM operation_logs';
    const params = [];
    const countParams = [];
    const conditions = [];

    // 处理空字符串、undefined 和字符串 "undefined"
    const hasType = type && type !== '' && type !== 'undefined';
    const hasTargetType = targetType && targetType !== '' && targetType !== 'undefined';
    const hasKeyword = keyword && keyword !== '' && keyword !== 'undefined';

    if (hasType) {
      conditions.push('type = ?');
      params.push(type);
      countParams.push(type);
    }
    if (hasTargetType) {
      conditions.push('target_type = ?');
      params.push(targetType);
      countParams.push(targetType);
    }
    if (hasKeyword) {
      conditions.push('description LIKE ?');
      params.push(`%${keyword}%`);
      countParams.push(`%${keyword}%`);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    // LIMIT 和 OFFSET 直接拼接到 SQL（某些 MySQL 版本不支持预编译的 LIMIT 参数）
    const offset = (page - 1) * pageSize;
    sql += ` ORDER BY timestamp DESC LIMIT ${pageSize} OFFSET ${offset}`;

    const [rows] = await pool.query(sql, params);
    
    let countSql = 'SELECT COUNT(*) as total FROM operation_logs';
    if (conditions.length > 0) {
      countSql += ' WHERE ' + conditions.join(' AND ');
    }
    const [countResult] = await pool.execute(countSql, countParams);
    
    res.json({
      code: 200,
      message: 'success',
      data: {
        list: rows,
        total: countResult[0].total,
        page: page,
        pageSize: pageSize
      }
    });
  } catch (error) {
    console.error('获取操作日志失败:', error);
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取导入历史
app.get('/api/logs/import-history', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM import_history ORDER BY timestamp DESC');
    res.json({ code: 200, message: 'success', data: rows });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 清空操作日志
app.delete('/api/logs/operations', async (req, res) => {
  try {
    await pool.execute('DELETE FROM operation_logs');
    res.json({ code: 200, message: 'success', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 清空导入历史
app.delete('/api/logs/import-history', async (req, res) => {
  try {
    await pool.execute('DELETE FROM import_history');
    res.json({ code: 200, message: 'success', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取抖音导入历史
app.get('/api/logs/douyin-import-history', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM douyin_import_history ORDER BY timestamp DESC');
    res.json({ code: 200, message: 'success', data: rows });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 清空抖音导入历史
app.delete('/api/logs/douyin-import-history', async (req, res) => {
  try {
    await pool.execute('DELETE FROM douyin_import_history');
    res.json({ code: 200, message: 'success', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// ==================== 导入 API ====================

// 解析BOM Excel
app.post('/api/import/parse', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ code: 400, message: '请上传文件' });
    }
    
    const workbook = xlsx.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = xlsx.utils.sheet_to_json(worksheet, { header: 1 });
    
    // 解析逻辑（简化版）
    const materials = [];
    const products = [];
    const errors = [];
    
    // 清理临时文件
    fs.unlinkSync(req.file.path);
    
    res.json({ code: 200, message: 'success', data: { materials, products, errors } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 确认导入BOM
app.post('/api/import/confirm', async (req, res) => {
  try {
    const { materials, products, mode, fileName } = req.body;
    const operator = '管理员'; // 可以从session获取
    
    // 导入逻辑
    let importedMaterials = 0;
    let importedProducts = 0;
    const errors = [];
    const now = Date.now();
    
    // 导入原料
    if (materials && materials.length > 0) {
      for (const m of materials) {
        try {
          // 先检查是否存在
          const [existing] = await pool.query('SELECT id FROM materials WHERE id = ?', [m.id]);
          
          if (existing.length > 0) {
            // 存在则更新
            if (mode === 'overwrite' || mode === 'merge') {
              await pool.query(
                `UPDATE materials SET name = ?, category = ?, unit = ?, purchase_price = ?, yield_rate = ?, supplier = ?, remark = ?, bulk_purchase_price = ?, bulk_quantity = ?, bulk_unit = ?, price_calc_mode = ?, updated_at = ? WHERE id = ?`,
                [m.name, m.category, m.unit, m.purchasePrice || 0, m.yieldRate || 100, m.supplier || '', m.remark || '', m.bulkPurchasePrice || 0, m.bulkQuantity || 0, m.bulkUnit || '件', m.priceCalcMode || 'auto', now, m.id]
              );
              importedMaterials++;
            } else if (mode === 'skip') {
              // 跳过已存在的
              continue;
            }
          } else {
            // 不存在则插入
            await pool.query(
              'INSERT INTO materials (id, name, category, unit, purchase_price, yield_rate, supplier, remark, bulk_purchase_price, bulk_quantity, bulk_unit, price_calc_mode, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [m.id, m.name, m.category, m.unit, m.purchasePrice || 0, m.yieldRate || 100, m.supplier || '', m.remark || '', m.bulkPurchasePrice || 0, m.bulkQuantity || 0, m.bulkUnit || '件', m.priceCalcMode || 'auto', now, now]
            );
            importedMaterials++;
          }
        } catch (err) {
          console.error('导入原料失败:', m.id, err.message);
          errors.push({ type: 'material', id: m.id, error: err.message });
        }
      }
    }
    
    // 导入产品
    if (products && products.length > 0) {
      for (const p of products) {
        try {
          // 计算单位成本
          let unitCost = 0;
          if (p.materials && p.materials.length > 0) {
            for (const m of p.materials) {
              const [rows] = await pool.query('SELECT purchase_price FROM materials WHERE id = ?', [m.materialId]);
              if (rows.length > 0 && m.isCostReference) {
                unitCost += parseFloat(rows[0].purchase_price) * parseFloat(m.netQuantity);
              }
            }
          }
          
          // 先检查产品是否存在
          const [existingProduct] = await pool.query('SELECT id FROM products WHERE id = ?', [p.id]);
          
          if (existingProduct.length > 0) {
            // 存在则更新
            if (mode === 'overwrite' || mode === 'merge') {
              await pool.query(
                `UPDATE products SET name = ?, category = ?, unit_cost = ?, is_active = ?, updated_at = ? WHERE id = ?`,
                [p.name, p.category, unitCost, p.isActive !== false, now, p.id]
              );
              
              // 删除旧配方
              await pool.query('DELETE FROM product_materials WHERE product_id = ?', [p.id]);
            } else if (mode === 'skip') {
              continue; // 跳过已存在的
            }
          } else {
            // 不存在则插入
            await pool.query(
              'INSERT INTO products (id, name, category, unit_cost, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
              [p.id, p.name, p.category, unitCost, p.isActive !== false, now, now]
            );
          }
          
          // 插入配方明细
          if (p.materials && p.materials.length > 0) {
            for (const m of p.materials) {
              // isCostReference 默认为 true，只有明确为 false 时才为 false
              const isCostRef = m.isCostReference !== false && m.isCostReference !== 'false' && m.isCostReference !== 0;
              await pool.query(
                'INSERT INTO product_materials (product_id, material_id, material_name, net_quantity, gross_quantity, is_cost_reference) VALUES (?, ?, ?, ?, ?, ?)',
                [p.id, m.materialId, m.materialName, m.netQuantity, m.grossQuantity, isCostRef]
              );
            }
          }
          importedProducts++;
        } catch (err) {
          console.error('导入产品失败:', p.id, err.message);
          errors.push({ type: 'product', id: p.id, error: err.message });
        }
      }
    }
    
    // 记录导入历史
    await pool.execute(
      'INSERT INTO import_history (id, timestamp, operator, file_name, material_count, product_count, import_mode, status, errors) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [`IMPORT_${Date.now()}`, now, operator, fileName, importedMaterials, importedProducts, mode, errors.length > 0 ? 'partial' : 'success', JSON.stringify(errors)]
    );
    
    // 清除相关缓存
    clearCache('/api/materials');
    clearCache('/api/products');
    
    res.json({ code: 200, message: 'success', data: { imported: importedMaterials + importedProducts, failed: errors.length } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 解析抖音商品Excel
app.post('/api/import/douyin/parse', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ code: 400, message: '请上传文件' });
    }
    
    const workbook = xlsx.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = xlsx.utils.sheet_to_json(worksheet);
    
    const packages = [];
    const errors = [];
    
    // 解析抖音商品数据
    for (const row of jsonData) {
      try {
        const pkg = {
          id: row['商家平台券ID'] || row['商品ID'] || `DY_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: row['商品名称'] || '',
          platformCouponId: row['商家平台券ID'] || '',
          salePrice: parseFloat(row['售卖价']) || 0,
          originalPrice: parseFloat(row['原价']) || 0,
          promotionalPrice: parseFloat(row['促销价']) || 0,
          stock: row['库存'] || '',
          channel: row['投放渠道'] || '',
          saleStartTime: row['售卖开始时间'] || '',
          saleEndTime: row['售卖结束时间'] || '',
          status: row['商品状态'] || '',
          merchantId: row['归属户ID'] || '',
          merchantName: row['归属户名称'] || '',
          type: row['商品类型'] || '',
          storeCount: parseInt(row['适用门店数']) || 0,
          couponType: row['券码类型'] || '',
          availableDays: row['可用日期'] || '',
          unavailableDays: row['不可用日期'] || '',
          availableHours: row['每日可用时段'] || ''
        };
        packages.push(pkg);
      } catch (err) {
        errors.push({ row, error: err.message });
      }
    }
    
    // 清理临时文件
    fs.unlinkSync(req.file.path);
    
    res.json({ code: 200, message: 'success', data: { packages, errors } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 确认导入抖音套餐
app.post('/api/import/douyin/confirm', async (req, res) => {
  try {
    const { packages, fileName } = req.body;
    const operator = '管理员';
    const now = Date.now();
    
    let imported = 0;
    const errors = [];
    
    if (packages && packages.length > 0) {
      for (const pkg of packages) {
        try {
          await pool.execute(
            `INSERT INTO douyin_packages (id, name, platform_coupon_id, sale_price, original_price, promotional_price, stock, channel, sale_start_time, sale_end_time, status, merchant_id, merchant_name, type, store_count, coupon_type, available_days, unavailable_days, available_hours, linked_products, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
             name = VALUES(name), sale_price = VALUES(sale_price), original_price = VALUES(original_price),
             promotional_price = VALUES(promotional_price), stock = VALUES(stock), channel = VALUES(channel),
             sale_start_time = VALUES(sale_start_time), sale_end_time = VALUES(sale_end_time),
             status = VALUES(status), updated_at = VALUES(updated_at)`,
            [pkg.id, pkg.name, pkg.platformCouponId, pkg.salePrice, pkg.originalPrice, pkg.promotionalPrice, pkg.stock, pkg.channel, pkg.saleStartTime, pkg.saleEndTime, pkg.status, pkg.merchantId, pkg.merchantName, pkg.type, pkg.storeCount, pkg.couponType, pkg.availableDays, pkg.unavailableDays, pkg.availableHours, JSON.stringify(pkg.linkedProducts || []), now, now]
          );
          imported++;
        } catch (err) {
          errors.push({ id: pkg.id, error: err.message });
        }
      }
    }
    
    // 记录导入历史
    await pool.execute(
      'INSERT INTO douyin_import_history (id, timestamp, operator, file_name, package_count, status, errors) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [`DY_IMPORT_${Date.now()}`, now, operator, fileName, imported, errors.length > 0 ? 'partial' : 'success', JSON.stringify(errors)]
    );
    
    // 清除抖音套餐列表缓存
    clearCache('/api/douyin/packages');
    
    res.json({ code: 200, message: 'success', data: { imported, failed: errors.length } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// ==================== 方案对比 API ====================

// 获取对比方案列表
app.get('/api/comparison/schemes', async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT cs.*, cr.name as record_name, cr.type as record_type, cr.result as record_result
      FROM comparison_schemes cs
      LEFT JOIN calculation_records cr ON cs.record_id = cr.id
      ORDER BY cs.created_at DESC
    `);
    
    const schemes = rows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      color: row.color,
      record: {
        id: row.record_id,
        name: row.record_name,
        type: row.record_type,
        result: JSON.parse(row.record_result || '{}')
      }
    }));
    
    res.json({ code: 200, message: 'success', data: schemes });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 添加对比方案
app.post('/api/comparison/schemes', async (req, res) => {
  try {
    const { name, description, recordId, color = '#409EFF' } = req.body;
    const id = `SCHEME_${Date.now()}`;
    const now = Date.now();
    
    await pool.execute(
      'INSERT INTO comparison_schemes (id, name, description, color, record_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, name, description, color, recordId, now]
    );
    
    // 获取关联的测算记录
    const [records] = await pool.execute('SELECT * FROM calculation_records WHERE id = ?', [recordId]);
    const record = records[0] || {};
    
    res.json({
      code: 200,
      message: 'success',
      data: {
        id,
        name,
        description,
        color,
        record: {
          id: recordId,
          name: record.name,
          type: record.type,
          result: JSON.parse(record.result || '{}')
        }
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 移除对比方案
app.delete('/api/comparison/schemes/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM comparison_schemes WHERE id = ?', [req.params.id]);
    res.json({ code: 200, message: 'success', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 清空对比方案
app.delete('/api/comparison/schemes', async (req, res) => {
  try {
    await pool.execute('DELETE FROM comparison_schemes');
    res.json({ code: 200, message: 'success', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// ==================== 用户 API ====================

// 获取当前操作人
app.get('/api/user/current', (req, res) => {
  res.json({ code: 200, message: 'success', data: '管理员' });
});

// 设置当前操作人
app.put('/api/user/current', (req, res) => {
  const { name } = req.body;
  res.json({ code: 200, message: 'success', data: name });
});

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// ==================== 缓存管理 API ====================

// 获取缓存统计
app.get('/api/cache/stats', (req, res) => {
  try {
    const stats = getCacheStats();
    res.json({ code: 200, message: 'success', data: stats });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 清除指定模式的缓存
app.post('/api/cache/clear', (req, res) => {
  try {
    const { pattern } = req.body;
    const count = clearCache(pattern || '');
    res.json({ code: 200, message: 'success', data: { cleared: count } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 清空所有缓存
app.post('/api/cache/clear-all', (req, res) => {
  try {
    const count = clearAllCache();
    res.json({ code: 200, message: 'success', data: { cleared: count } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// ==================== 定时清理日志功能 ====================

// 清理7天前的日志
async function cleanOldLogs() {
  try {
    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    
    // 清理操作日志
    const [operationResult] = await pool.execute(
      'DELETE FROM operation_logs WHERE timestamp < ?',
      [sevenDaysAgo]
    );
    
    // 清理导入历史
    const [importResult] = await pool.execute(
      'DELETE FROM import_history WHERE timestamp < ?',
      [sevenDaysAgo]
    );
    
    // 清理抖音导入历史
    const [douyinImportResult] = await pool.execute(
      'DELETE FROM douyin_import_history WHERE timestamp < ?',
      [sevenDaysAgo]
    );
    
    console.log(`[${new Date().toLocaleString()}] 日志清理完成:`);
    console.log(`  - 操作日志: ${operationResult.affectedRows} 条`);
    console.log(`  - 导入历史: ${importResult.affectedRows} 条`);
    console.log(`  - 抖音导入历史: ${douyinImportResult.affectedRows} 条`);
  } catch (error) {
    console.error('清理日志失败:', error);
  }
}

// 设置定时任务 - 每周一凌晨3点执行
function scheduleLogCleanup() {
  // 计算距离下周一凌晨3点的时间
  const now = new Date();
  const nextMonday = new Date(now);
  nextMonday.setDate(now.getDate() + ((1 + 7 - now.getDay()) % 7));
  nextMonday.setHours(3, 0, 0, 0);
  
  // 如果今天就是周一且已经过了3点，则下周执行
  if (now.getDay() === 1 && now.getHours() >= 3) {
    nextMonday.setDate(nextMonday.getDate() + 7);
  }
  
  const delay = nextMonday.getTime() - now.getTime();
  
  console.log(`下次日志清理时间: ${nextMonday.toLocaleString()}`);
  console.log(`距离下次清理还有: ${Math.floor(delay / (1000 * 60 * 60))} 小时`);
  
  // 首次执行
  setTimeout(() => {
    cleanOldLogs();
    // 之后每周执行一次
    setInterval(cleanOldLogs, 7 * 24 * 60 * 60 * 1000);
  }, delay);
}

// 手动触发清理（用于测试）
app.post('/api/logs/cleanup', async (req, res) => {
  try {
    await cleanOldLogs();
    res.json({ code: 200, message: '日志清理完成', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// AI套餐生成历史记录 API
app.get('/api/ai/package-history', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 20;
    const offset = (page - 1) * pageSize;

    const [rows] = await pool.execute(
      'SELECT * FROM ai_package_history ORDER BY timestamp DESC LIMIT ? OFFSET ?',
      [pageSize, offset]
    );

    const [countResult] = await pool.execute('SELECT COUNT(*) as total FROM ai_package_history');
    const total = countResult[0].total;

    const list = rows.map(row => ({
      id: row.id,
      timestamp: row.timestamp,
      constraints: JSON.parse(row.constraints_json),
      result: JSON.parse(row.result_json),
      isAdopted: row.is_adopted
    }));

    res.json({
      code: 200,
      message: 'success',
      data: { list, total, page, pageSize }
    });
  } catch (error) {
    console.error('获取AI生成历史失败:', error);
    res.status(500).json({ code: 500, message: '获取AI生成历史失败' });
  }
});

app.post('/api/ai/package-history', async (req, res) => {
  try {
    const { constraints, result } = req.body;
    const id = Date.now().toString();
    const timestamp = Date.now();

    await pool.execute(
      'INSERT INTO ai_package_history (id, timestamp, constraints_json, result_json, is_adopted, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, timestamp, JSON.stringify(constraints), JSON.stringify(result), false, timestamp]
    );

    res.json({
      code: 200,
      message: 'success',
      data: { id, timestamp }
    });
  } catch (error) {
    console.error('保存AI生成历史失败:', error);
    res.status(500).json({ code: 500, message: '保存AI生成历史失败' });
  }
});

app.delete('/api/ai/package-history/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM ai_package_history WHERE id = ?', [req.params.id]);
    res.json({ code: 200, message: 'success' });
  } catch (error) {
    console.error('删除AI生成历史失败:', error);
    res.status(500).json({ code: 500, message: '删除AI生成历史失败' });
  }
});

app.delete('/api/ai/package-history', async (req, res) => {
  try {
    await pool.execute('DELETE FROM ai_package_history');
    res.json({ code: 200, message: 'success' });
  } catch (error) {
    console.error('清空AI生成历史失败:', error);
    res.status(500).json({ code: 500, message: '清空AI生成历史失败' });
  }
});

// AI智能套餐搭配路由
const aiRoutes = require('./src/routes/ai');
app.use('/api/ai', aiRoutes);
console.log('✅ AI智能套餐路由已注册');

// 启动服务器
async function start() {
  try {
    await initDatabase();
    
    // 启动定时清理任务
    scheduleLogCleanup();
    
    app.listen(PORT, () => {
      console.log(`服务器运行在端口 ${PORT}`);
      console.log(`API地址: http://localhost:${PORT}/api`);
      console.log('✅ 定时清理日志任务已启动（每周一凌晨3点）');
    });
  } catch (error) {
    console.error('启动失败:', error);
    process.exit(1);
  }
}

start();
