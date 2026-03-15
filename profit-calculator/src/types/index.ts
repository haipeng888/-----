// 原料档案
export interface Material {
  id: string              // 物料编码（如 BLJ00018）
  name: string            // 物料名称（如 70-80腿肉）
  category: string        // 分类：肉类/包材/蔬菜/酱料/腌料/耗材
  unit: string            // 使用单位（用户自定义，如：个、克、千克、升、毫升等）
  purchasePrice: number   // 采购单价（元）
  yieldRate: number       // 出成率（默认100%）
  supplier?: string       // 供应商（可选）
  remark?: string         // 备注（可选）
  // 整件采购相关字段
  bulkPurchasePrice: number  // 整件采购价（元）
  bulkQuantity: number       // 整件数量
  bulkUnit: string           // 整件单位（用户自定义，如：箱、袋、桶、件等）
  // 采购单价计算模式
  priceCalcMode: 'auto' | 'manual'  // 'auto' 自动计算 / 'manual' 手动输入
  createdAt: number       // 创建时间戳
  updatedAt: number       // 更新时间戳
}

// 采购价格变更历史记录
export interface MaterialPriceHistory {
  id: string              // 记录ID
  timestamp: number       // 变更时间戳
  operator: string        // 操作人
  materialId: string      // 原料ID
  materialName: string    // 原料名称
  oldBulkPurchasePrice: number   // 变更前整件采购价
  newBulkPurchasePrice: number   // 变更后整件采购价
  oldBulkQuantity: number        // 变更前整件数量
  newBulkQuantity: number        // 变更后整件数量
  oldPurchasePrice: number       // 变更前采购单价
  newPurchasePrice: number       // 变更后采购单价
}

// 产品配方中的原料明细
export interface ProductMaterial {
  materialId: string      // 原料ID
  materialName: string    // 原料名称（冗余存储）
  netQuantity: number     // 净料量
  grossQuantity: number   // 毛料量
  isCostReference: boolean // 是否计为参考成本
}

// 产品配方
export interface Product {
  id: string              // SPUID（如 18559694209）
  name: string            // 商品名称（如 奥尔良鸡肉卷）
  spec?: string           // 规格
  category: string        // 产品分类
  materials: ProductMaterial[]  // 配方明细
  unitCost: number        // 单位变动成本（自动计算）
  isActive: boolean       // 是否启用
  createdAt: number
  updatedAt: number
}

// 物料分类
export const MATERIAL_CATEGORIES = [
  { value: 'meat', label: '肉类' },
  { value: 'vegetable', label: '蔬菜' },
  { value: 'sauce', label: '酱料' },
  { value: 'seasoning', label: '腌料' },
  { value: 'packaging', label: '包材' },
  { value: 'consumable', label: '耗材' }
] as const

// 产品分类
export const PRODUCT_CATEGORIES = [
  { value: 'burger', label: '中国汉堡' },
  { value: 'wrap', label: '鸡肉卷' },
  { value: 'snack', label: '小食' },
  { value: 'drink', label: '饮品' },
  { value: 'combo', label: '套餐' }
] as const

// 采购单价计算模式选项
export const PRICE_CALC_MODES = [
  { value: 'auto', label: '自动计算', description: '根据整件采购价和数量自动计算' },
  { value: 'manual', label: '手动输入', description: '直接输入采购单价' }
] as const
