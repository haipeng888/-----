// API 接口层 - 后端模式
// 所有请求都发送到服务器后端

import { httpGet, httpPost, httpPut, httpDelete, httpUpload } from './http'
import type { Material, MaterialPriceHistory, Product } from '@/types'
import type { OperationLog, ImportHistory } from '@/types/operation'
import type { CalculationRecord } from '@/types/calculation'
import type { DouyinPackage } from '@/types/douyin'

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

export const materialApi = {
  // 获取原料列表
  getList: async (params?: { category?: string; keyword?: string; sortField?: string; sortOrder?: string }): Promise<ApiResponse<Material[]>> => {
    return httpGet('/materials', params)
  },

  // 获取单个原料
  getById: async (id: string): Promise<ApiResponse<Material | null>> => {
    return httpGet(`/materials/${id}`)
  },

  // 新增原料
  create: async (data: Omit<Material, 'createdAt' | 'updatedAt'>): Promise<ApiResponse<Material>> => {
    return httpPost('/materials', data)
  },

  // 更新原料
  update: async (id: string, data: Partial<Material>): Promise<ApiResponse<Material>> => {
    return httpPut(`/materials/${id}`, data)
  },

  // 删除原料
  delete: async (id: string): Promise<ApiResponse<void>> => {
    return httpDelete(`/materials/${id}`)
  },

  // 批量更新价格（按分类）
  batchUpdatePrice: async (category: string, rate: number): Promise<ApiResponse<void>> => {
    return httpPost('/materials/batch-update-price', { category, rate })
  },

  // 批量修改原料分类
  batchUpdateCategory: async (ids: string[], category: string): Promise<ApiResponse<void>> => {
    return httpPost('/materials/batch-update-category', { ids, category })
  },

  // 获取原料价格变更历史
  getPriceHistory: async (id: string, params?: { page?: number; pageSize?: number }): Promise<ApiResponse<PaginatedResponse<MaterialPriceHistory>>> => {
    return httpGet(`/materials/${id}/price-history`, params)
  },

  // 计算采购单价
  calculatePrice: async (bulkPurchasePrice: number, bulkQuantity: number): Promise<ApiResponse<{ purchasePrice: number; bulkPurchasePrice: number; bulkQuantity: number }>> => {
    return httpPost('/materials/calculate-price', { bulkPurchasePrice, bulkQuantity })
  },

  // 保存分类配置
  saveCategories: async (categories: {value: string, label: string}[]): Promise<ApiResponse<void>> => {
    return httpPost('/materials/categories', { categories })
  },

  // 获取分类配置
  getCategories: async (): Promise<ApiResponse<{value: string, label: string}[]>> => {
    return httpGet('/materials/categories')
  }
}

// ==================== 产品配方 API ====================

export const productApi = {
  // 获取产品列表
  getList: async (params?: { category?: string; keyword?: string; isActive?: boolean }): Promise<ApiResponse<Product[]>> => {
    return httpGet('/products', params)
  },

  // 获取单个产品
  getById: async (id: string): Promise<ApiResponse<Product | null>> => {
    return httpGet(`/products/${id}`)
  },

  // 新增产品
  create: async (data: Omit<Product, 'createdAt' | 'updatedAt' | 'unitCost'>): Promise<ApiResponse<Product>> => {
    return httpPost('/products', data)
  },

  // 更新产品
  update: async (id: string, data: Partial<Product>): Promise<ApiResponse<Product>> => {
    return httpPut(`/products/${id}`, data)
  },

  // 删除产品
  delete: async (id: string): Promise<ApiResponse<void>> => {
    return httpDelete(`/products/${id}`)
  },

  // 复制产品
  copy: async (id: string, newName: string): Promise<ApiResponse<Product | null>> => {
    return httpPost(`/products/${id}/copy`, { newName })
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
    return httpGet('/douyin/packages', params)
  },

  // 获取单个套餐
  getPackageById: async (id: string): Promise<ApiResponse<DouyinPackage>> => {
    return httpGet(`/douyin/packages/${id}`)
  },

  // 创建套餐
  createPackage: async (data: Partial<DouyinPackage>): Promise<ApiResponse<DouyinPackage>> => {
    return httpPost('/douyin/packages', data)
  },

  // 更新套餐
  updatePackage: async (id: string, data: Partial<DouyinPackage>): Promise<ApiResponse<DouyinPackage>> => {
    return httpPut(`/douyin/packages/${id}`, data)
  },

  // 删除套餐
  deletePackage: async (id: string): Promise<ApiResponse<void>> => {
    return httpDelete(`/douyin/packages/${id}`)
  },

  // 关联本地产品
  linkProduct: async (id: string, productData: { productId: string; productName: string; quantity: number; unitCost: number }): Promise<ApiResponse<void>> => {
    return httpPost(`/douyin/packages/${id}/link-product`, productData)
  },

  // 移除关联产品
  unlinkProduct: async (id: string, productId: string): Promise<ApiResponse<void>> => {
    return httpDelete(`/douyin/packages/${id}/link-product/${productId}`)
  },

  // 批量更新关联产品
  updateLinkedProducts: async (id: string, linkedProducts: Array<{ productId: string; productName: string; quantity: number; unitCost: number }>): Promise<ApiResponse<void>> => {
    return httpPut(`/douyin/packages/${id}/link-products`, { linkedProducts })
  },

  // 计算套餐成本
  calculateCost: async (id: string): Promise<ApiResponse<{ cost: number; profit: number; profitRate: number }>> => {
    return httpGet(`/douyin/packages/${id}/cost`)
  },

  // 获取套餐统计
  getStatistics: async (): Promise<ApiResponse<any>> => {
    return httpGet('/douyin/packages/statistics')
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
    return httpGet('/calculations', params)
  },

  // 获取单个测算记录
  getById: async (id: string): Promise<ApiResponse<CalculationRecord>> => {
    return httpGet(`/calculations/${id}`)
  },

  // 保存测算记录
  create: async (data: Omit<CalculationRecord, 'createdAt' | 'updatedAt'>): Promise<ApiResponse<CalculationRecord>> => {
    return httpPost('/calculations', data)
  },

  // 更新测算记录
  update: async (id: string, data: Partial<CalculationRecord>): Promise<ApiResponse<CalculationRecord>> => {
    return httpPut(`/calculations/${id}`, data)
  },

  // 删除测算记录
  delete: async (id: string): Promise<ApiResponse<void>> => {
    return httpDelete(`/calculations/${id}`)
  },

  // 切换收藏状态
  toggleFavorite: async (id: string): Promise<ApiResponse<{ id: string; isFavorite: boolean }>> => {
    return httpPut(`/calculations/${id}/favorite`, {})
  },

  // 获取测算统计
  getStatistics: async (): Promise<ApiResponse<any>> => {
    return httpGet('/calculations/statistics')
  },

  // 导出测算记录
  export: async (params?: { type?: string; startDate?: number; endDate?: number }): Promise<Blob> => {
    const queryString = params
      ? '?' + new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString()
      : ''
    
    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'
    const response = await fetch(`${baseUrl}/calculations/export${queryString}`, {
      method: 'GET'
    })
    
    if (!response.ok) {
      throw new Error('导出失败')
    }
    
    return response.blob()
  }
}

// ==================== 方案对比 API ====================

export const comparisonApi = {
  // 获取对比方案列表
  getSchemes: async (): Promise<ApiResponse<any[]>> => {
    return httpGet('/comparison/schemes')
  },

  // 添加对比方案
  addScheme: async (data: { name: string; description?: string; recordId: string; color?: string }): Promise<ApiResponse<any>> => {
    return httpPost('/comparison/schemes', data)
  },

  // 移除对比方案
  removeScheme: async (id: string): Promise<ApiResponse<void>> => {
    return httpDelete(`/comparison/schemes/${id}`)
  },

  // 清空对比方案
  clearSchemes: async (): Promise<ApiResponse<void>> => {
    return httpDelete('/comparison/schemes')
  }
}

// ==================== 导入 API ====================

export const importApi = {
  // 上传并解析BOM Excel
  parseExcel: async (file: File): Promise<ApiResponse<{ materials: Material[]; products: Product[]; errors: string[] }>> => {
    return httpUpload('/import/parse', file)
  },

  // 确认导入BOM
  confirmImport: async (params: {
    materials: Material[]
    products: Product[]
    mode: string
    fileName: string
  }): Promise<ApiResponse<{ imported: number; failed: number }>> => {
    return httpPost('/import/confirm', params)
  },

  // 解析抖音商品Excel
  parseDouyinExcel: async (file: File): Promise<ApiResponse<{ packages: DouyinPackage[]; errors: string[] }>> => {
    return httpUpload('/import/douyin/parse', file)
  },

  // 确认导入抖音套餐
  confirmDouyinImport: async (params: {
    packages: DouyinPackage[]
    fileName: string
  }): Promise<ApiResponse<{ imported: number; failed: number }>> => {
    return httpPost('/import/douyin/confirm', params)
  }
}

// ==================== 日志 API ====================

export const logApi = {
  // 保存操作日志
  saveOperationLog: async (log: OperationLog): Promise<ApiResponse<{ id: string }>> => {
    return httpPost('/logs/operations', log)
  },

  // 批量保存操作日志
  batchSaveOperationLogs: async (logs: OperationLog[]): Promise<ApiResponse<{ count: number }>> => {
    return httpPost('/logs/operations/batch', { logs })
  },

  // 获取操作日志列表
  getOperationLogs: async (params?: {
    type?: string
    targetType?: string
    keyword?: string
    page?: number
    pageSize?: number
  }): Promise<ApiResponse<PaginatedResponse<OperationLog>>> => {
    return httpGet('/logs/operations', params)
  },

  // 获取导入历史
  getImportHistory: async (): Promise<ApiResponse<ImportHistory[]>> => {
    return httpGet('/logs/import-history')
  },

  // 获取抖音导入历史
  getDouyinImportHistory: async (): Promise<ApiResponse<ImportHistory[]>> => {
    return httpGet('/logs/douyin-import-history')
  },

  // 清空操作日志
  clearOperationLogs: async (): Promise<ApiResponse<void>> => {
    return httpDelete('/logs/operations')
  },

  // 清空导入历史
  clearImportHistory: async (): Promise<ApiResponse<void>> => {
    return httpDelete('/logs/import-history')
  },

  // 清空抖音导入历史
  clearDouyinImportHistory: async (): Promise<ApiResponse<void>> => {
    return httpDelete('/logs/douyin-import-history')
  },

  // 手动触发日志清理（测试用）
  cleanupLogs: async (): Promise<ApiResponse<void>> => {
    return httpPost('/logs/cleanup', {})
  }
}

// ==================== 用户/设置 API ====================

export const userApi = {
  // 获取当前操作人
  getCurrentOperator: async (): Promise<ApiResponse<string>> => {
    return httpGet('/user/current')
  },

  // 设置当前操作人
  setCurrentOperator: async (name: string): Promise<ApiResponse<void>> => {
    return httpPut('/user/current', { name })
  }
}

// ==================== AI智能套餐 API ====================

import type { PackageConstraints, AIRecommendation, AIDataSummary, AIServiceStatus } from '@/types/ai'

export const aiApi = {
  // 获取数据摘要
  getDataSummary: async (): Promise<ApiResponse<AIDataSummary>> => {
    return httpGet('/ai/data-summary')
  },

  // 生成套餐搭配建议
  generatePackage: async (constraints: PackageConstraints): Promise<ApiResponse<AIRecommendation>> => {
    return httpPost('/ai/generate-package', { constraints })
  },

  // 流式生成套餐（带执行过程）
  generatePackageStream: (constraints: PackageConstraints, onStep: (step: string, data: any) => void): Promise<AIRecommendation> => {
    return new Promise((resolve, reject) => {
      const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'
      const eventSource = new EventSource(`${baseURL}/ai/generate-package-stream`, {
        // @ts-ignore
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ constraints })
      })
      
      // 由于EventSource不支持POST，我们用fetch来处理SSE
      fetch(`${baseURL}/ai/generate-package-stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ constraints })
      }).then(async response => {
        const reader = response.body?.getReader()
        if (!reader) {
          reject(new Error('无法读取响应流'))
          return
        }
        
        const decoder = new TextDecoder()
        let buffer = ''
        
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n\n')
          buffer = lines.pop() || ''
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6))
                onStep(data.step, data)
                
                if (data.step === 'done') {
                  resolve(data.data)
                } else if (data.step === 'error') {
                  reject(new Error(data.message))
                }
              } catch (e) {
                console.warn('解析SSE数据失败:', e)
              }
            }
          }
        }
      }).catch(reject)
    })
  },

  // 获取AI生成历史
  getPackageHistory: async (params?: { page?: number; pageSize?: number }): Promise<ApiResponse<PaginatedResponse<any>>> => {
    return httpGet('/ai/package-history', params)
  },

  // 保存AI生成历史
  savePackageHistory: async (data: { constraints: PackageConstraints; result: AIRecommendation }): Promise<ApiResponse<{ id: string; timestamp: number }>> => {
    return httpPost('/ai/package-history', data)
  },

  // 删除AI生成历史
  deletePackageHistory: async (id: string): Promise<ApiResponse<void>> => {
    return httpDelete(`/ai/package-history/${id}`)
  },

  // 清空AI生成历史
  clearPackageHistory: async (): Promise<ApiResponse<void>> => {
    return httpDelete('/ai/package-history')
  },

  // 获取AI服务状态
  getStatus: async (): Promise<ApiResponse<AIServiceStatus>> => {
    return httpGet('/ai/status')
  },

  // 清除AI缓存
  clearCache: async (): Promise<ApiResponse<{ cleared: boolean }>> => {
    return httpPost('/ai/clear-cache', {})
  }
}

// ==================== 对话式AI API ====================

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  metadata?: {
    intent?: string
    hasPackage?: boolean
    actions?: Array<{ type: string; label: string }>
  }
}

export interface ChatSession {
  id: string
  createdAt: Date
  updatedAt: Date
  messageCount: number
  context: {
    constraints: PackageConstraints
    state: 'idle' | 'collecting' | 'generating' | 'completed'
    generatedPackagesCount: number
  }
}

export interface ChatResponse {
  message: ChatMessage
  session: ChatSession
  package?: AIRecommendation
}

export const chatAIApi = {
  // 创建新对话会话
  createSession: async (): Promise<ApiResponse<{ sessionId: string; createdAt: Date }>> => {
    return httpPost('/ai/chat/session', {})
  },

  // 发送消息
  sendMessage: async (sessionId: string, message: string): Promise<ApiResponse<ChatResponse>> => {
    return httpPost(`/ai/chat/${sessionId}/message`, { message })
  },

  // 获取对话历史
  getHistory: async (sessionId: string): Promise<ApiResponse<{
    sessionId: string
    messages: ChatMessage[]
    context: ChatSession['context']
  }>> => {
    return httpGet(`/ai/chat/${sessionId}/history`)
  },

  // 获取当前生成的套餐
  getCurrentPackage: async (sessionId: string): Promise<ApiResponse<{
    package: AIRecommendation
    allPackages: AIRecommendation[]
  }>> => {
    return httpGet(`/ai/chat/${sessionId}/package`)
  },

  // 清空对话
  clearSession: async (sessionId: string): Promise<ApiResponse<{ sessionId: string }>> => {
    return httpPost(`/ai/chat/${sessionId}/clear`, {})
  },

  // 删除会话
  deleteSession: async (sessionId: string): Promise<ApiResponse<void>> => {
    return httpDelete(`/ai/chat/${sessionId}`)
  },

  // 获取会话统计
  getStats: async (): Promise<ApiResponse<{ activeSessions: number; keys: string[] }>> => {
    return httpGet('/ai/chat-stats')
  }
}
