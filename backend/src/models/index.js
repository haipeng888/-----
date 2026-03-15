const { sequelize } = require('../config/database');
const { DataTypes } = require('sequelize');

// 原料档案模型
const Material = sequelize.define('Material', {
  id: {
    type: DataTypes.STRING(50),
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  category: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  unit: {
    type: DataTypes.STRING(20),
    allowNull: false
  },
  purchasePrice: {
    type: DataTypes.DECIMAL(10, 4),
    defaultValue: 0
  },
  yieldRate: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 100
  },
  supplier: {
    type: DataTypes.STRING(100)
  },
  remark: {
    type: DataTypes.TEXT
  },
  // 整件采购价（元）
  bulkPurchasePrice: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  // 整件数量
  bulkQuantity: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  // 整件单位（用户自定义，如：箱、袋、桶、件等）
  bulkUnit: {
    type: DataTypes.STRING(20),
    defaultValue: '件'
  },
  // 采购单价计算模式：'auto' 自动计算 / 'manual' 手动输入
  priceCalcMode: {
    type: DataTypes.STRING(10),
    defaultValue: 'auto'
  }
}, {
  tableName: 'materials',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  underscored: true  // 自动将驼峰命名转换为下划线命名
});

// 产品配方模型
const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.STRING(50),
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  category: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  unitCost: {
    type: DataTypes.DECIMAL(10, 4),
    defaultValue: 0
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'products',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  underscored: true
});

// 产品配方明细模型
const ProductMaterial = sequelize.define('ProductMaterial', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  productId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    references: {
      model: Product,
      key: 'id'
    }
  },
  materialId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    references: {
      model: Material,
      key: 'id'
    }
  },
  materialName: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  netQuantity: {
    type: DataTypes.DECIMAL(10, 4),
    allowNull: false
  },
  grossQuantity: {
    type: DataTypes.DECIMAL(10, 4),
    allowNull: false
  },
  isCostReference: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'product_materials',
  timestamps: false,
  underscored: true
});

// 抖音套餐模型
const DouyinPackage = sequelize.define('DouyinPackage', {
  id: {
    type: DataTypes.STRING(100),
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  platformCouponId: {
    type: DataTypes.STRING(100)
  },
  salePrice: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  originalPrice: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  promotionalPrice: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  stock: {
    type: DataTypes.STRING(100)
  },
  channel: {
    type: DataTypes.STRING(50)
  },
  saleStartTime: {
    type: DataTypes.STRING(50)
  },
  saleEndTime: {
    type: DataTypes.STRING(50)
  },
  status: {
    type: DataTypes.STRING(20)
  },
  merchantId: {
    type: DataTypes.STRING(100)
  },
  merchantName: {
    type: DataTypes.STRING(100)
  },
  type: {
    type: DataTypes.STRING(50)
  },
  storeCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  couponType: {
    type: DataTypes.STRING(50)
  },
  availableDays: {
    type: DataTypes.STRING(100)
  },
  unavailableDays: {
    type: DataTypes.STRING(100)
  },
  availableHours: {
    type: DataTypes.STRING(100)
  },
  linkedProducts: {
    type: DataTypes.JSON
  }
}, {
  tableName: 'douyin_packages',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  underscored: true
});

// 测算记录模型
const CalculationRecord = sequelize.define('CalculationRecord', {
  id: {
    type: DataTypes.STRING(100),
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  type: {
    type: DataTypes.STRING(20),
    allowNull: false
  },
  params: {
    type: DataTypes.JSON,
    allowNull: false
  },
  result: {
    type: DataTypes.JSON,
    allowNull: false
  },
  notes: {
    type: DataTypes.TEXT
  },
  tags: {
    type: DataTypes.JSON
  },
  isFavorite: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  tableName: 'calculation_records',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  underscored: true
});

// 操作日志模型
const OperationLog = sequelize.define('OperationLog', {
  id: {
    type: DataTypes.STRING(100),
    primaryKey: true
  },
  timestamp: {
    type: DataTypes.BIGINT,
    allowNull: false
  },
  operator: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  type: {
    type: DataTypes.STRING(20),
    allowNull: false
  },
  targetType: {
    type: DataTypes.STRING(20),
    allowNull: false
  },
  targetId: {
    type: DataTypes.STRING(50)
  },
  targetName: {
    type: DataTypes.STRING(100)
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  details: {
    type: DataTypes.JSON
  }
}, {
  tableName: 'operation_logs',
  timestamps: false,
  underscored: true
});

// 导入历史模型
const ImportHistory = sequelize.define('ImportHistory', {
  id: {
    type: DataTypes.STRING(100),
    primaryKey: true
  },
  timestamp: {
    type: DataTypes.BIGINT,
    allowNull: false
  },
  operator: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  fileName: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  materialCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  productCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  importMode: {
    type: DataTypes.STRING(20)
  },
  status: {
    type: DataTypes.STRING(20),
    allowNull: false
  },
  errors: {
    type: DataTypes.JSON
  }
}, {
  tableName: 'import_history',
  timestamps: false,
  underscored: true
});

// 采购价格变更历史记录模型
const MaterialPriceHistory = sequelize.define('MaterialPriceHistory', {
  id: {
    type: DataTypes.STRING(100),
    primaryKey: true
  },
  timestamp: {
    type: DataTypes.BIGINT,
    allowNull: false
  },
  operator: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  materialId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    references: {
      model: Material,
      key: 'id'
    }
  },
  materialName: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  oldBulkPurchasePrice: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  newBulkPurchasePrice: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  oldBulkQuantity: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  newBulkQuantity: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  oldPurchasePrice: {
    type: DataTypes.DECIMAL(10, 4),
    defaultValue: 0
  },
  newPurchasePrice: {
    type: DataTypes.DECIMAL(10, 4),
    defaultValue: 0
  }
}, {
  tableName: 'material_price_history',
  timestamps: false,
  underscored: true
});

// 建立关联关系
Product.hasMany(ProductMaterial, { foreignKey: 'productId', as: 'materials' });
ProductMaterial.belongsTo(Product, { foreignKey: 'productId' });
ProductMaterial.belongsTo(Material, { foreignKey: 'materialId' });

// 导入AI套餐库模型
const AIPackageLibrary = require('./aiPackageLibrary');

// 导入抖音订单模型
const DouyinOrder = require('./douyinOrder');

module.exports = {
  Material,
  Product,
  ProductMaterial,
  DouyinPackage,
  CalculationRecord,
  OperationLog,
  ImportHistory,
  MaterialPriceHistory,
  sequelize,
  AIPackageLibrary,
  DouyinOrder
};
