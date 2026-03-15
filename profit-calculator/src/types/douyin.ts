// 抖音团购套餐类型定义

// 抖音套餐
export interface DouyinPackage {
  id: string              // 商品ID
  name: string            // 商品名称
  platformCouponId: string // 商家平台券ID
  salePrice: number       // 售价（实际销售价）
  originalPrice: number   // 原价/划线价
  promotionalPrice: number // 商促价
  stock: string           // 库存状态
  channel: string         // 投放渠道
  saleStartTime: string   // 售卖开始时间
  saleEndTime: string     // 售卖结束时间
  status: string          // 商品状态
  merchantId: string      // 商品归属户
  merchantName: string    // 归属户名称
  type: string            // 商品类型
  storeCount: number      // 适用门店数
  couponType: string      // 券码类型
  availableDays: string   // 可用日期
  unavailableDays: string // 不可用日期
  availableHours: string  // 每日可用时段
  createdAt: number       // 导入时间
  updatedAt: number       // 更新时间
  
  // 关联的本地产品
  linkedProducts: DouyinPackageProduct[]
}

// 抖音套餐关联的产品
export interface DouyinPackageProduct {
  productId: string       // 本地产品ID
  productName: string     // 本地产品名称
  quantity: number        // 数量
  unitCost: number        // 单位成本
}

// 抖音导入历史
export interface DouyinImportHistory {
  id: string
  timestamp: number
  operator: string
  fileName: string
  packageCount: number
  status: 'success' | 'partial' | 'failed'
  errors: string[]
}

// 抖音套餐筛选条件
export interface DouyinPackageFilter {
  keyword?: string
  status?: string
  channel?: string
  minPrice?: number
  maxPrice?: number
}

// 投放渠道选项
export const DOUYIN_CHANNELS = [
  { value: '仅直播间展示', label: '仅直播间展示' },
  { value: '仅线上售卖', label: '仅线上售卖' },
  { value: '全渠道', label: '全渠道' },
] as const

// 商品状态选项
export const DOUYIN_STATUS = [
  { value: '在线', label: '在线' },
  { value: '下线', label: '下线' },
  { value: '审核中', label: '审核中' },
] as const
