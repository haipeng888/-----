// API 接口层 - 为前后端分离预留
// 根据环境变量自动切换：本地存储 或 HTTP 请求

import type { Material, MaterialPriceHistory, Product } from '@/types'
import type { OperationLog, ImportHistory } from '@/types/operation'
import type { CalculationRecord } from '@/types/calculation'
import type { DouyinPackage } from '@/types/douyin'

// 导入后端API
import * as backend from './backend'

// 是否使用后端模式
const USE_BACKEND = import.meta.env.VITE_USE_BACKEND === 'true'
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

console.log(`[API模式] ${USE_BACKEND ? '后端模式' : '本地存储模式'}`)
console.log(`[API地址] ${API_BASE_URL}`)

// API 响应格式
interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

// 分页响应格式
interface PaginatedResponse<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

// ==================== 原料档案 API ====================

// 排序函数
const sortMaterials = (list: Material[], sortField: string, sortOrder?: string): Material[] => {
  const field = sortField as keyof Material
  const order = sortOrder || 'asc'

  return [...list].sort((a, b) => {
    const aVal = a[field]
    const bVal = b[field]

    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return order === 'asc'
        ? aVal.localeCompare(bVal, 'zh-CN')
        : bVal.localeCompare(aVal, 'zh-CN')
    }

    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return order === 'asc' ? aVal - bVal : bVal - aVal
    }

    return 0
  })
}

export const materialApi = {
  // 获取原料列表
  getList: async (params?: { category?: string; keyword?: string; sortField?: string; sortOrder?: string }): Promise<ApiResponse<Material[]>> => {
    if (USE_BACKEND) {
      // 后端模式：先获取数据，再在前端排序（因为后端可能不支持排序）
      const res = await backend.materialApi.getList(params)
      if (res.code === 200 && params?.sortField) {
        const sortedData = sortMaterials(res.data, params.sortField, params.sortOrder)
        return { ...res, data: sortedData }
      }
      return res
    }

    // 本地存储模式
    const { useMaterialsStore } = await import('@/stores/materials')
    const store = useMaterialsStore()
    let list = [...store.materialList]

    if (params?.category) {
      list = list.filter(m => m.category === params.category)
    }
    if (params?.keyword) {
      const kw = params.keyword.toLowerCase()
      list = list.filter(m => m.name.toLowerCase().includes(kw) || m.id.toLowerCase().includes(kw))
    }

    // 本地排序处理
    if (params?.sortField) {
      list = sortMaterials(list, params.sortField, params.sortOrder)
    }

    return { code: 200, message: 'success', data: list }
  },

  // 获取单个原料
  getById: async (id: string): Promise<ApiResponse<Material | null>> => {
    if (USE_BACKEND) {
      return backend.materialApi.getById(id)
    }
    
    const { useMaterialsStore } = await import('@/stores/materials')
    const store = useMaterialsStore()
    const material = store.getMaterialById(id)
    return { code: 200, message: 'success', data: material || null }
  },

  // 新增原料
  create: async (data: Omit<Material, 'createdAt' | 'updatedAt'>): Promise<ApiResponse<Material>> => {
    if (USE_BACKEND) {
      return backend.materialApi.create(data)
    }
    
    const { useMaterialsStore } = await import('@/stores/materials')
    const store = useMaterialsStore()
    const material = await store.addMaterial(data)
    
    const { useOperationLogsStore } = await import('@/stores/operationLogs')
    const logStore = useOperationLogsStore()
    logStore.addLog('create', 'material', `新增原料 "${data.name}" (${data.id})`, data.id, data.name)
    
    return { code: 200, message: 'success', data: material }
  },

  // 更新原料
  update: async (id: string, data: Partial<Material>): Promise<ApiResponse<Material>> => {
    if (USE_BACKEND) {
      return backend.materialApi.update(id, data)
    }
    
    const { useMaterialsStore } = await import('@/stores/materials')
    const store = useMaterialsStore()
    const material = await store.updateMaterial(id, data)
    
    if (material) {
      const { useOperationLogsStore } = await import('@/stores/operationLogs')
      const logStore = useOperationLogsStore()
      logStore.addLog('update', 'material', `修改原料 "${material.name}" (${id})`, id, material.name, data)
    }
    
    return { code: 200, message: 'success', data: material! }
  },

  // 删除原料
  delete: async (id: string): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.materialApi.delete(id)
    }
    
    const { useMaterialsStore } = await import('@/stores/materials')
    const store = useMaterialsStore()
    const material = store.getMaterialById(id)
    
    if (material) {
      store.deleteMaterial(id)
      
      const { useOperationLogsStore } = await import('@/stores/operationLogs')
      const logStore = useOperationLogsStore()
      logStore.addLog('delete', 'material', `删除原料 "${material.name}" (${id})`, id, material.name)
    }
    
    return { code: 200, message: 'success', data: undefined }
  },

  // 批量更新价格（按分类）
  batchUpdatePrice: async (category: string, rate: number): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.materialApi.batchUpdatePrice(category, rate)
    }

    const { useMaterialsStore } = await import('@/stores/materials')
    const store = useMaterialsStore()
    store.batchUpdatePriceByCategory(category, rate)

    return { code: 200, message: 'success', data: undefined }
  },

  // 批量修改原料分类
  batchUpdateCategory: async (ids: string[], category: string): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.materialApi.batchUpdateCategory(ids, category)
    }

    // 本地存储模式
    const { useMaterialsStore } = await import('@/stores/materials')
    const store = useMaterialsStore()
    
    ids.forEach(id => {
      store.updateMaterial(id, { category })
    })

    return { code: 200, message: 'success', data: undefined }
  },

  // 获取原料价格变更历史
  getPriceHistory: async (id: string, params?: { page?: number; pageSize?: number }): Promise<ApiResponse<PaginatedResponse<MaterialPriceHistory>>> => {
    // 尝试从后端获取
    if (USE_BACKEND) {
      try {
        const res = await backend.materialApi.getPriceHistory(id, params)
        if (res.code === 200) {
          // 转换后端返回的字段名到前端期望的字段名
          const convertedList = res.data.list.map((item: any) => ({
            id: item.id,
            materialId: item.materialId,
            materialName: item.materialName || '',
            timestamp: item.timestamp,
            operator: item.operator,
            oldPurchasePrice: item.oldPrice || 0,
            newPurchasePrice: item.newPrice || 0,
            oldBulkPurchasePrice: item.oldBulkPurchasePrice || 0,
            newBulkPurchasePrice: item.newBulkPurchasePrice || 0,
            oldBulkQuantity: item.bulkQuantity || 0,
            newBulkQuantity: item.bulkQuantity || 0,
            reason: item.reason || '价格调整'
          }))
          return {
            code: 200,
            message: 'success',
            data: {
              list: convertedList,
              total: res.data.total,
              page: res.data.page,
              pageSize: res.data.pageSize
            }
          }
        }
      } catch (error) {
        console.log('后端价格历史接口不可用，尝试从操作日志中提取')
      }
    }

    // 从操作日志中提取价格变更历史
    const { useOperationLogsStore } = await import('@/stores/operationLogs')
    const { useMaterialsStore } = await import('@/stores/materials')
    const logStore = useOperationLogsStore()
    const materialStore = useMaterialsStore()

    // 获取该原料的操作日志
    const logs = logStore.operationLogs.filter(
      log => log.targetType === 'material' && log.targetId === id && log.type === 'update'
    )

    // 从日志中提取价格变更记录
    const historyList: MaterialPriceHistory[] = []

    for (const log of logs) {
      if (log.details && (log.details.oldPrice !== undefined || log.details.newPrice !== undefined)) {
        const material = materialStore.getMaterialById(id)
        historyList.push({
          id: `HISTORY_${log.id}`,
          materialId: id,
          materialName: material?.name || log.targetName || '未知原料',
          oldPurchasePrice: log.details.oldPrice || 0,
          newPurchasePrice: log.details.newPrice || 0,
          oldBulkPurchasePrice: log.details.oldBulkPrice || 0,
          newBulkPurchasePrice: log.details.newBulkPrice || 0,
          oldBulkQuantity: log.details.oldBulkQty || 0,
          newBulkQuantity: log.details.newBulkQty || 0,
          operator: log.operator,
          timestamp: log.timestamp,
          remark: log.description
        })
      }
    }

    // 按时间倒序排列
    historyList.sort((a, b) => b.timestamp - a.timestamp)

    // 分页
    const page = params?.page || 1
    const pageSize = params?.pageSize || 10
    const start = (page - 1) * pageSize
    const end = start + pageSize

    return {
      code: 200,
      message: 'success',
      data: {
        list: historyList.slice(start, end),
        total: historyList.length,
        page,
        pageSize
      }
    }
  },

  // 计算采购单价
  calculatePrice: async (bulkPurchasePrice: number, bulkQuantity: number): Promise<ApiResponse<{ purchasePrice: number; bulkPurchasePrice: number; bulkQuantity: number }>> => {
    if (USE_BACKEND) {
      return backend.materialApi.calculatePrice(bulkPurchasePrice, bulkQuantity)
    }

    // 本地存储模式 - 直接计算
    const purchasePrice = bulkQuantity > 0 ? Number((bulkPurchasePrice / bulkQuantity).toFixed(4)) : 0
    return {
      code: 200,
      message: 'success',
      data: {
        purchasePrice,
        bulkPurchasePrice,
        bulkQuantity
      }
    }
  },

  // 保存分类配置
  saveCategories: async (categories: {value: string, label: string}[]): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.materialApi.saveCategories(categories)
    }

    // 本地存储模式 - 保存到localStorage
    localStorage.setItem('material_categories', JSON.stringify(categories))
    return { code: 200, message: 'success', data: undefined }
  },

  // 获取分类配置
  getCategories: async (): Promise<ApiResponse<{value: string, label: string}[]>> => {
    if (USE_BACKEND) {
      return backend.materialApi.getCategories()
    }

    // 本地存储模式 - 从localStorage读取
    const stored = localStorage.getItem('material_categories')
    if (stored) {
      return { code: 200, message: 'success', data: JSON.parse(stored) }
    }
    // 返回默认分类
    return { 
      code: 200, 
      message: 'success', 
      data: [
        { value: 'meat', label: '肉类' },
        { value: 'vegetable', label: '蔬菜' },
        { value: 'seasoning', label: '调料' },
        { value: 'packaging', label: '包装' },
        { value: 'other', label: '其他' }
      ]
    }
  }
}

// ==================== 产品配方 API ====================

export const productApi = {
  // 获取产品列表
  getList: async (params?: { category?: string; keyword?: string; isActive?: boolean }): Promise<ApiResponse<Product[]>> => {
    if (USE_BACKEND) {
      return backend.productApi.getList(params)
    }
    
    const { useProductsStore } = await import('@/stores/products')
    const store = useProductsStore()
    let list = store.productList
    
    if (params?.category) {
      list = list.filter(p => p.category === params.category)
    }
    if (params?.keyword) {
      const kw = params.keyword.toLowerCase()
      list = list.filter(p => p.name.toLowerCase().includes(kw))
    }
    if (params?.isActive !== undefined) {
      list = list.filter(p => p.isActive === params.isActive)
    }
    
    return { code: 200, message: 'success', data: list }
  },

  // 获取单个产品
  getById: async (id: string): Promise<ApiResponse<Product | null>> => {
    if (USE_BACKEND) {
      return backend.productApi.getById(id)
    }
    
    const { useProductsStore } = await import('@/stores/products')
    const store = useProductsStore()
    const product = store.getProductById(id)
    return { code: 200, message: 'success', data: product || null }
  },

  // 新增产品
  create: async (data: Omit<Product, 'createdAt' | 'updatedAt' | 'unitCost'>): Promise<ApiResponse<Product>> => {
    if (USE_BACKEND) {
      return backend.productApi.create(data)
    }
    
    const { useProductsStore } = await import('@/stores/products')
    const store = useProductsStore()
    const product = store.addProduct(data)
    
    const { useOperationLogsStore } = await import('@/stores/operationLogs')
    const logStore = useOperationLogsStore()
    logStore.addLog('create', 'product', `新增产品 "${data.name}" (${data.id})`, data.id, data.name)
    
    return { code: 200, message: 'success', data: product }
  },

  // 更新产品
  update: async (id: string, data: Partial<Product>): Promise<ApiResponse<Product>> => {
    if (USE_BACKEND) {
      return backend.productApi.update(id, data)
    }
    
    const { useProductsStore } = await import('@/stores/products')
    const store = useProductsStore()
    const product = store.updateProduct(id, data)
    
    if (product) {
      const { useOperationLogsStore } = await import('@/stores/operationLogs')
      const logStore = useOperationLogsStore()
      logStore.addLog('update', 'product', `修改产品 "${product.name}" (${id})`, id, product.name, data)
    }
    
    return { code: 200, message: 'success', data: product! }
  },

  // 删除产品
  delete: async (id: string): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.productApi.delete(id)
    }
    
    const { useProductsStore } = await import('@/stores/products')
    const store = useProductsStore()
    const product = store.getProductById(id)
    
    if (product) {
      store.deleteProduct(id)
      
      const { useOperationLogsStore } = await import('@/stores/operationLogs')
      const logStore = useOperationLogsStore()
      logStore.addLog('delete', 'product', `删除产品 "${product.name}" (${id})`, id, product.name)
    }
    
    return { code: 200, message: 'success', data: undefined }
  },

  // 复制产品
  copy: async (id: string, newName: string): Promise<ApiResponse<Product | null>> => {
    if (USE_BACKEND) {
      return backend.productApi.copy(id, newName)
    }
    
    const { useProductsStore } = await import('@/stores/products')
    const store = useProductsStore()
    const product = await store.copyProduct(id, newName)
    
    if (product) {
      const { useOperationLogsStore } = await import('@/stores/operationLogs')
      const logStore = useOperationLogsStore()
      logStore.addLog('create', 'product', `复制产品 "${newName}" (来源: ${id})`, product.id, newName)
    }
    
    return { code: 200, message: 'success', data: product }
  }
}

// ==================== 抖音团购 API ====================

export const douyinApi = {
  // 获取套餐列表
  getPackages: async (params?: { 
    keyword?: string; 
    status?: string; 
    channel?: string;
    page?: number;
    pageSize?: number;
  }): Promise<ApiResponse<PaginatedResponse<DouyinPackage>>> => {
    if (USE_BACKEND) {
      return backend.douyinApi.getPackages(params)
    }
    
    const { useDouyinStore } = await import('@/stores/douyin')
    const store = useDouyinStore()
    let list = store.packages
    
    if (params?.status) {
      list = list.filter(p => p.status === params.status)
    }
    if (params?.channel) {
      list = list.filter(p => p.channel === params.channel)
    }
    if (params?.keyword) {
      const kw = params.keyword.toLowerCase()
      list = list.filter(p => p.name.toLowerCase().includes(kw))
    }
    
    const page = params?.page || 1
    const pageSize = params?.pageSize || 20
    const start = (page - 1) * pageSize
    const end = start + pageSize
    
    return {
      code: 200,
      message: 'success',
      data: {
        list: list.slice(start, end),
        total: list.length,
        page,
        pageSize
      }
    }
  },

  // 获取单个套餐
  getPackageById: async (id: string): Promise<ApiResponse<DouyinPackage>> => {
    if (USE_BACKEND) {
      return backend.douyinApi.getPackageById(id)
    }
    
    const { useDouyinStore } = await import('@/stores/douyin')
    const store = useDouyinStore()
    const pkg = store.packages.find(p => p.id === id)
    return { code: 200, message: 'success', data: pkg! }
  },

  // 创建套餐
  createPackage: async (data: Partial<DouyinPackage>): Promise<ApiResponse<DouyinPackage>> => {
    if (USE_BACKEND) {
      return backend.douyinApi.createPackage(data)
    }
    
    const { useDouyinStore } = await import('@/stores/douyin')
    const store = useDouyinStore()
    const pkg = store.addPackage(data as DouyinPackage)
    return { code: 200, message: 'success', data: pkg }
  },

  // 更新套餐
  updatePackage: async (id: string, data: Partial<DouyinPackage>): Promise<ApiResponse<DouyinPackage>> => {
    if (USE_BACKEND) {
      return backend.douyinApi.updatePackage(id, data)
    }
    
    const { useDouyinStore } = await import('@/stores/douyin')
    const store = useDouyinStore()
    const pkg = store.updatePackage(id, data)
    return { code: 200, message: 'success', data: pkg! }
  },

  // 删除套餐
  deletePackage: async (id: string): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.douyinApi.deletePackage(id)
    }
    
    const { useDouyinStore } = await import('@/stores/douyin')
    const store = useDouyinStore()
    store.deletePackage(id)
    return { code: 200, message: 'success', data: undefined }
  },

  // 关联本地产品
  linkProduct: async (id: string, productData: { productId: string; productName: string; quantity: number; unitCost: number }): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.douyinApi.linkProduct(id, productData)
    }
    
    const { useDouyinStore } = await import('@/stores/douyin')
    const store = useDouyinStore()
    store.linkProduct(id, productData)
    return { code: 200, message: 'success', data: undefined }
  },

  // 移除关联产品
  unlinkProduct: async (id: string, productId: string): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.douyinApi.unlinkProduct(id, productId)
    }
    
    const { useDouyinStore } = await import('@/stores/douyin')
    const store = useDouyinStore()
    store.unlinkProduct(id, productId)
    return { code: 200, message: 'success', data: undefined }
  },

  // 计算套餐成本
  calculateCost: async (id: string): Promise<ApiResponse<{ cost: number; profit: number; profitRate: number }>> => {
    if (USE_BACKEND) {
      return backend.douyinApi.calculateCost(id)
    }
    
    const { useDouyinStore } = await import('@/stores/douyin')
    const store = useDouyinStore()
    const result = store.calculatePackageCost(id)
    return { code: 200, message: 'success', data: result }
  },

  // 获取套餐统计
  getStatistics: async (): Promise<ApiResponse<any>> => {
    if (USE_BACKEND) {
      return backend.douyinApi.getStatistics()
    }
    
    const { useDouyinStore } = await import('@/stores/douyin')
    const store = useDouyinStore()
    const stats = store.statistics
    return { code: 200, message: 'success', data: stats }
  }
}

// ==================== 测算记录 API ====================

export const calculationApi = {
  // 获取测算记录列表
  getList: async (params?: {
    type?: string;
    keyword?: string;
    startDate?: number;
    endDate?: number;
    isFavorite?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<ApiResponse<PaginatedResponse<CalculationRecord>>> => {
    if (USE_BACKEND) {
      return backend.calculationApi.getList(params)
    }
    
    const { useCalculationsStore } = await import('@/stores/calculations')
    const store = useCalculationsStore()
    let list = store.records
    
    if (params?.type) {
      list = list.filter(r => r.type === params.type)
    }
    if (params?.isFavorite !== undefined) {
      list = list.filter(r => r.isFavorite === params.isFavorite)
    }
    if (params?.keyword) {
      const kw = params.keyword.toLowerCase()
      list = list.filter(r => r.name.toLowerCase().includes(kw))
    }
    
    list.sort((a, b) => b.createdAt - a.createdAt)
    
    const page = params?.page || 1
    const pageSize = params?.pageSize || 20
    const start = (page - 1) * pageSize
    const end = start + pageSize
    
    return {
      code: 200,
      message: 'success',
      data: {
        list: list.slice(start, end),
        total: list.length,
        page,
        pageSize
      }
    }
  },

  // 获取单个测算记录
  getById: async (id: string): Promise<ApiResponse<CalculationRecord>> => {
    if (USE_BACKEND) {
      return backend.calculationApi.getById(id)
    }
    
    const { useCalculationsStore } = await import('@/stores/calculations')
    const store = useCalculationsStore()
    const record = store.getRecordById(id)
    return { code: 200, message: 'success', data: record! }
  },

  // 保存测算记录
  create: async (data: Omit<CalculationRecord, 'createdAt' | 'updatedAt'>): Promise<ApiResponse<CalculationRecord>> => {
    // 深度清理数据，将 undefined 转换为 null
    const cleanValue = (value: any): any => {
      if (value === undefined) return null
      if (value === null) return null
      if (typeof value === 'object') {
        if (Array.isArray(value)) {
          return value.map(cleanValue)
        }
        const cleaned: any = {}
        for (const key in value) {
          cleaned[key] = cleanValue(value[key])
        }
        return cleaned
      }
      return value
    }

    const cleanData = cleanValue(data)
    console.log('【保存测算】清理后的数据:', JSON.stringify(cleanData, null, 2))

    if (USE_BACKEND) {
      return backend.calculationApi.create(cleanData)
    }

    const { useCalculationsStore } = await import('@/stores/calculations')
    const store = useCalculationsStore()
    const record = store.addRecord(cleanData)
    return { code: 200, message: 'success', data: record }
  },

  // 更新测算记录
  update: async (id: string, data: Partial<CalculationRecord>): Promise<ApiResponse<CalculationRecord>> => {
    if (USE_BACKEND) {
      return backend.calculationApi.update(id, data)
    }
    
    const { useCalculationsStore } = await import('@/stores/calculations')
    const store = useCalculationsStore()
    const record = store.updateRecord(id, data)
    return { code: 200, message: 'success', data: record! }
  },

  // 删除测算记录
  delete: async (id: string): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.calculationApi.delete(id)
    }
    
    const { useCalculationsStore } = await import('@/stores/calculations')
    const store = useCalculationsStore()
    store.deleteRecord(id)
    return { code: 200, message: 'success', data: undefined }
  },

  // 切换收藏状态
  toggleFavorite: async (id: string): Promise<ApiResponse<{ id: string; isFavorite: boolean }>> => {
    if (USE_BACKEND) {
      return backend.calculationApi.toggleFavorite(id)
    }
    
    const { useCalculationsStore } = await import('@/stores/calculations')
    const store = useCalculationsStore()
    const result = store.toggleFavorite(id)
    return { code: 200, message: 'success', data: result }
  },

  // 获取测算统计
  getStatistics: async (): Promise<ApiResponse<any>> => {
    if (USE_BACKEND) {
      return backend.calculationApi.getStatistics()
    }
    
    const { useCalculationsStore } = await import('@/stores/calculations')
    const store = useCalculationsStore()
    const stats = store.statistics
    return { code: 200, message: 'success', data: stats }
  },

  // 导出测算记录
  export: async (params?: { type?: string; startDate?: number; endDate?: number }): Promise<Blob> => {
    if (USE_BACKEND) {
      return backend.calculationApi.export(params)
    }
    
    // 本地模式导出（简化版）
    const { useCalculationsStore } = await import('@/stores/calculations')
    const store = useCalculationsStore()
    const records = store.records
    
    const csvContent = [
      ['名称', '类型', '收入', '成本', '毛利', '毛利率'].join(','),
      ...records.map(r => [
        r.name,
        r.type,
        r.result.revenue,
        r.result.cost,
        r.result.profit,
        r.result.profitRate
      ].join(','))
    ].join('\n')
    
    return new Blob([csvContent], { type: 'text/csv' })
  }
}

// ==================== 方案对比 API ====================

export const comparisonApi = {
  // 获取对比方案列表
  getSchemes: async (): Promise<ApiResponse<any[]>> => {
    if (USE_BACKEND) {
      return backend.comparisonApi.getSchemes()
    }
    
    const { useCalculationsStore } = await import('@/stores/calculations')
    const store = useCalculationsStore()
    return { code: 200, message: 'success', data: store.comparisonSchemes }
  },

  // 添加对比方案
  addScheme: async (data: { name: string; description?: string; recordId: string; color?: string }): Promise<ApiResponse<any>> => {
    if (USE_BACKEND) {
      return backend.comparisonApi.addScheme(data)
    }
    
    const { useCalculationsStore } = await import('@/stores/calculations')
    const store = useCalculationsStore()
    const scheme = store.addComparisonScheme(data)
    return { code: 200, message: 'success', data: scheme }
  },

  // 移除对比方案
  removeScheme: async (id: string): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.comparisonApi.removeScheme(id)
    }
    
    const { useCalculationsStore } = await import('@/stores/calculations')
    const store = useCalculationsStore()
    store.removeComparisonScheme(id)
    return { code: 200, message: 'success', data: undefined }
  },

  // 清空对比方案
  clearSchemes: async (): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.comparisonApi.clearSchemes()
    }
    
    const { useCalculationsStore } = await import('@/stores/calculations')
    const store = useCalculationsStore()
    store.clearComparisonSchemes()
    return { code: 200, message: 'success', data: undefined }
  }
}

// ==================== 导入 API ====================

export const importApi = {
  // 上传并解析BOM Excel
  parseExcel: async (file: File): Promise<ApiResponse<{ materials: Material[]; products: Product[]; errors: string[] }>> => {
    if (USE_BACKEND) {
      return backend.importApi.parseExcel(file)
    }
    
    const { importFromExcel } = await import('@/utils/excelImporter')
    const result = await importFromExcel(file)
    return { code: 200, message: 'success', data: result }
  },

  // 确认导入BOM
  confirmImport: async (params: {
    materials: Material[]
    products: Product[]
    mode: string
    fileName: string
  }): Promise<ApiResponse<{ imported: number; failed: number }>> => {
    if (USE_BACKEND) {
      return backend.importApi.confirmImport(params)
    }
    
    const { useMaterialsStore } = await import('@/stores/materials')
    const { useProductsStore } = await import('@/stores/products')
    const { useOperationLogsStore } = await import('@/stores/operationLogs')
    
    const materialStore = useMaterialsStore()
    const productStore = useProductsStore()
    const logStore = useOperationLogsStore()

    let imported = 0
    
    if (params.mode === 'overwrite') {
      params.materials.forEach(m => {
        materialStore.addMaterial(m)
        imported++
      })
      params.products.forEach(p => {
        productStore.addProduct(p)
        imported++
      })
    } else if (params.mode === 'skip') {
      params.materials.forEach(m => {
        if (!materialStore.getMaterialById(m.id)) {
          materialStore.addMaterial(m)
          imported++
        }
      })
      params.products.forEach(p => {
        if (!productStore.getProductById(p.id)) {
          productStore.addProduct(p)
          imported++
        }
      })
    }

    logStore.addImportHistory(
      params.fileName,
      params.materials.length,
      params.products.length,
      params.mode,
      'success',
      []
    )

    return { code: 200, message: 'success', data: { imported, failed: 0 } }
  },

  // 解析抖音商品Excel
  parseDouyinExcel: async (file: File): Promise<ApiResponse<{ packages: DouyinPackage[]; errors: string[] }>> => {
    if (USE_BACKEND) {
      return backend.importApi.parseDouyinExcel(file)
    }
    
    // 本地模式暂不支持
    return { code: 200, message: 'success', data: { packages: [], errors: [] } }
  },

  // 确认导入抖音套餐
  confirmDouyinImport: async (params: {
    packages: DouyinPackage[]
    fileName: string
  }): Promise<ApiResponse<{ imported: number; failed: number }>> => {
    if (USE_BACKEND) {
      return backend.importApi.confirmDouyinImport(params)
    }
    
    const { useDouyinStore } = await import('@/stores/douyin')
    const store = useDouyinStore()
    
    params.packages.forEach(pkg => store.addPackage(pkg))
    
    return { code: 200, message: 'success', data: { imported: params.packages.length, failed: 0 } }
  }
}

// ==================== 日志 API ====================

export const logApi = {
  // 获取操作日志列表
  getOperationLogs: async (params?: {
    type?: string
    targetType?: string
    keyword?: string
    page?: number
    pageSize?: number
  }): Promise<ApiResponse<PaginatedResponse<OperationLog>>> => {
    if (USE_BACKEND) {
      return backend.logApi.getOperationLogs(params)
    }
    
    const { useOperationLogsStore } = await import('@/stores/operationLogs')
    const store = useOperationLogsStore()
    
    let list = [...store.operationLogs]
    
    if (params?.type) {
      list = list.filter(log => log.type === params.type)
    }
    if (params?.targetType) {
      list = list.filter(log => log.targetType === params.targetType)
    }
    if (params?.keyword) {
      const kw = params.keyword.toLowerCase()
      list = list.filter(log => log.description.toLowerCase().includes(kw))
    }
    
    list.sort((a, b) => b.timestamp - a.timestamp)
    
    const page = params?.page || 1
    const pageSize = params?.pageSize || 20
    const start = (page - 1) * pageSize
    const end = start + pageSize
    
    return {
      code: 200,
      message: 'success',
      data: {
        list: list.slice(start, end),
        total: list.length,
        page,
        pageSize
      }
    }
  },

  // 获取导入历史
  getImportHistory: async (): Promise<ApiResponse<ImportHistory[]>> => {
    if (USE_BACKEND) {
      return backend.logApi.getImportHistory()
    }
    
    const { useOperationLogsStore } = await import('@/stores/operationLogs')
    const store = useOperationLogsStore()
    const list = [...store.importHistory].sort((a, b) => b.timestamp - a.timestamp)
    return { code: 200, message: 'success', data: list }
  },

  // 获取抖音导入历史
  getDouyinImportHistory: async (): Promise<ApiResponse<ImportHistory[]>> => {
    if (USE_BACKEND) {
      return backend.logApi.getDouyinImportHistory()
    }
    
    // 本地模式暂无抖音导入历史
    return { code: 200, message: 'success', data: [] }
  },

  // 清空操作日志
  clearOperationLogs: async (): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.logApi.clearOperationLogs()
    }
    
    const { useOperationLogsStore } = await import('@/stores/operationLogs')
    const store = useOperationLogsStore()
    store.clearLogs()
    return { code: 200, message: 'success', data: undefined }
  },

  // 清空导入历史
  clearImportHistory: async (): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.logApi.clearImportHistory()
    }
    
    const { useOperationLogsStore } = await import('@/stores/operationLogs')
    const store = useOperationLogsStore()
    store.clearImportHistory()
    return { code: 200, message: 'success', data: undefined }
  },

  // 清空抖音导入历史
  clearDouyinImportHistory: async (): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.logApi.clearDouyinImportHistory()
    }
    
    return { code: 200, message: 'success', data: undefined }
  }
}

// ==================== 用户/设置 API ====================

export const userApi = {
  // 获取当前操作人
  getCurrentOperator: async (): Promise<ApiResponse<string>> => {
    if (USE_BACKEND) {
      return backend.userApi.getCurrentOperator()
    }
    
    const { useOperationLogsStore } = await import('@/stores/operationLogs')
    const store = useOperationLogsStore()
    return { code: 200, message: 'success', data: store.operator }
  },

  // 设置当前操作人
  setCurrentOperator: async (name: string): Promise<ApiResponse<void>> => {
    if (USE_BACKEND) {
      return backend.userApi.setCurrentOperator(name)
    }
    
    const { useOperationLogsStore } = await import('@/stores/operationLogs')
    const store = useOperationLogsStore()
    store.setOperator(name)
    return { code: 200, message: 'success', data: undefined }
  }
}
