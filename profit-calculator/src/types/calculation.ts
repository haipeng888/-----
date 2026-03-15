import type { Material } from './material'
import type { Product } from './product'

// 测算类型
export type CalculationType = 'single' | 'combo' | 'break_even' | 'fixed_cost'

// 渠道类型
export type ChannelType = 'meituan' | 'eleme' | 'douyin' | 'offline' | 'other'

// 渠道配置
export interface ChannelConfig {
  type: ChannelType
  name: string
  commissionRate: number
  deliveryFee: number
  packagingFee: number
}

// 单品测算参数
export interface SingleCalculationParams {
  productId: string
  productName: string
  salePrice: number
  costPrice: number
  quantity: number
}

// 套餐测算参数
export interface ComboCalculationParams {
  name: string
  items: {
    productId: string
    productName: string
    quantity: number
    unitPrice: number
    unitCost: number
  }[]
  channel: ChannelConfig
  salePrice: number
}

// 固定成本项
export interface FixedCostItem {
  id: string
  name: string
  amount: number
  period: 'daily' | 'monthly' | 'yearly'
}

// 固定成本分摊参数
export interface FixedCostAllocationParams {
  fixedCosts: FixedCostItem[]
  dailySalesVolume: number
  targetPeriod: 'daily' | 'monthly'
}

// 盈亏平衡参数
export interface BreakEvenParams {
  fixedCosts: FixedCostItem[]
  variableCostPerUnit: number
  salePricePerUnit: number
  targetPeriod: 'daily' | 'monthly'
}

// 测算结果
export interface CalculationResult {
  // 基础数据
  revenue: number
  cost: number
  profit: number
  profitRate: number
  
  // 渠道相关
  channelCommission: number
  actualRevenue: number
  
  // 固定成本分摊
  fixedCostAllocation: number
  
  // 盈亏平衡
  breakEvenPoint: number
  breakEvenRevenue: number
  safetyMargin: number
}

// 测算记录
export interface CalculationRecord {
  id: string
  name: string
  type: CalculationType
  createdAt: number
  updatedAt: number
  
  // 输入参数
  params: SingleCalculationParams | ComboCalculationParams | BreakEvenParams | FixedCostAllocationParams
  
  // 测算结果
  result: CalculationResult
  
  // 备注
  notes?: string
  
  // 标签
  tags?: string[]
  
  // 是否收藏
  isFavorite: boolean
}

// 测算方案（用于多方案对比）
export interface CalculationScheme {
  id: string
  name: string
  description?: string
  color: string
  record: CalculationRecord
}

// 价格历史记录
export interface PriceHistoryRecord {
  id: string
  targetId: string
  targetType: 'material' | 'product'
  targetName: string
  price: number
  timestamp: number
  note?: string
}

// 默认渠道配置
export const defaultChannels: ChannelConfig[] = [
  { type: 'meituan', name: '美团外卖', commissionRate: 23, deliveryFee: 0, packagingFee: 0 },
  { type: 'eleme', name: '饿了么', commissionRate: 22, deliveryFee: 0, packagingFee: 0 },
  { type: 'douyin', name: '抖音团购', commissionRate: 5, deliveryFee: 0, packagingFee: 0 },
  { type: 'offline', name: '堂食/自取', commissionRate: 0, deliveryFee: 0, packagingFee: 0 },
  { type: 'other', name: '其他渠道', commissionRate: 0, deliveryFee: 0, packagingFee: 0 },
]

// 测算记录筛选条件
export interface CalculationRecordFilter {
  type?: CalculationType
  keyword?: string
  startDate?: number
  endDate?: number
  tags?: string[]
  isFavorite?: boolean
}
