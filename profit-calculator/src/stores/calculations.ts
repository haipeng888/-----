import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type {
  CalculationRecord,
  CalculationType,
  CalculationRecordFilter,
  CalculationScheme,
  PriceHistoryRecord,
} from '@/types/calculation'
import { useOperationLogsStore } from './operationLogs'
import { calculationApi } from '@/api'

// 是否使用后端模式
const USE_BACKEND = import.meta.env.VITE_USE_BACKEND === 'true'

export const useCalculationsStore = defineStore('calculations', () => {
  // 测算记录列表
  const calculationRecords = ref<CalculationRecord[]>([])
  
  // 价格历史记录
  const priceHistory = ref<PriceHistoryRecord[]>([])
  
  // 对比方案列表
  const comparisonSchemes = ref<CalculationScheme[]>([])
  
  // 标签列表
  const tags = ref<string[]>(['单品测算', '套餐测算', '盈亏平衡', '固定成本'])
  
  // 日志 store
  const logsStore = useOperationLogsStore()
  
  // 加载状态
  const loading = ref(false)

  // 计算属性：按时间倒序排列的记录
  const sortedRecords = computed(() => {
    return [...calculationRecords.value].sort((a, b) => b.createdAt - a.createdAt)
  })

  // 计算属性：收藏的记录
  const favoriteRecords = computed(() => {
    return sortedRecords.value.filter(record => record.isFavorite)
  })

  // 生成唯一ID
  const generateId = () => {
    return `CALC_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  // 从API获取测算记录列表
  const fetchRecords = async (params?: { type?: string; keyword?: string; isFavorite?: boolean }) => {
    if (!USE_BACKEND) return
    
    loading.value = true
    try {
      const res = await calculationApi.getList(params)
      if (res.code === 200) {
        calculationRecords.value = res.data.list
        console.log('✅ Store: 从API获取测算记录:', res.data.list.length, '条')
      }
    } catch (error) {
      console.error('❌ Store: 获取测算记录失败:', error)
    } finally {
      loading.value = false
    }
  }

  // 添加测算记录
  const addRecord = async (record: Omit<CalculationRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
    // 如果使用后端，先调用API
    if (USE_BACKEND) {
      const res = await calculationApi.create(record)
      if (res.code === 200) {
        calculationRecords.value.push(res.data)
        console.log('✅ Store: 测算记录已保存到后端')
        return res.data
      } else {
        throw new Error(res.message)
      }
    }
    
    // 本地模式
    const newRecord: CalculationRecord = {
      ...record,
      id: generateId(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    calculationRecords.value.push(newRecord)
    
    // 记录操作日志
    logsStore.addLog(
      'create',
      'calculation',
      `保存测算记录: ${newRecord.name}`,
      newRecord.id,
      newRecord.name,
      { type: newRecord.type, profit: newRecord.result?.profit || 0 }
    )
    
    return newRecord
  }

  // 更新测算记录
  const updateRecord = (id: string, updates: Partial<CalculationRecord>) => {
    const index = calculationRecords.value.findIndex(r => r.id === id)
    if (index === -1) return null
    
    const oldRecord = calculationRecords.value[index]
    const updatedRecord = {
      ...oldRecord,
      ...updates,
      updatedAt: Date.now(),
    }
    calculationRecords.value[index] = updatedRecord
    
    // 记录操作日志
    logsStore.addLog(
      'update',
      'calculation',
      `更新测算记录: ${updatedRecord.name}`,
      updatedRecord.id,
      updatedRecord.name,
      { type: updatedRecord.type }
    )
    
    return updatedRecord
  }

  // 删除测算记录
  const deleteRecord = (id: string) => {
    const index = calculationRecords.value.findIndex(r => r.id === id)
    if (index === -1) return false
    
    const record = calculationRecords.value[index]
    calculationRecords.value.splice(index, 1)
    
    // 同时删除相关的对比方案
    comparisonSchemes.value = comparisonSchemes.value.filter(s => s.record.id !== id)
    
    // 记录操作日志
    logsStore.addLog(
      'delete',
      'calculation',
      `删除测算记录: ${record.name}`,
      record.id,
      record.name,
      { type: record.type }
    )
    
    return true
  }

  // 切换收藏状态
  const toggleFavorite = (id: string) => {
    const record = calculationRecords.value.find(r => r.id === id)
    if (!record) return null
    
    record.isFavorite = !record.isFavorite
    record.updatedAt = Date.now()
    
    // 记录操作日志
    logsStore.addLog(
      'update',
      'calculation',
      `${record.isFavorite ? '收藏' : '取消收藏'}测算记录: ${record.name}`,
      record.id,
      record.name
    )
    
    return record
  }

  // 根据ID获取记录
  const getRecordById = (id: string) => {
    return calculationRecords.value.find(r => r.id === id)
  }

  // 筛选记录
  const filterRecords = (filter: CalculationRecordFilter) => {
    return calculationRecords.value.filter(record => {
      // 类型筛选
      if (filter.type && record.type !== filter.type) return false
      
      // 关键词筛选
      if (filter.keyword) {
        const keyword = filter.keyword.toLowerCase()
        const matchName = record.name.toLowerCase().includes(keyword)
        const matchNotes = record.notes?.toLowerCase().includes(keyword)
        if (!matchName && !matchNotes) return false
      }
      
      // 日期范围筛选
      if (filter.startDate && record.createdAt < filter.startDate) return false
      if (filter.endDate && record.createdAt > filter.endDate) return false
      
      // 标签筛选
      if (filter.tags && filter.tags.length > 0) {
        const hasTag = filter.tags.some(tag => record.tags?.includes(tag))
        if (!hasTag) return false
      }
      
      // 收藏筛选
      if (filter.isFavorite !== undefined && record.isFavorite !== filter.isFavorite) return false
      
      return true
    })
  }

  // 添加价格历史记录
  const addPriceHistory = (record: Omit<PriceHistoryRecord, 'id' | 'timestamp'>) => {
    const newRecord: PriceHistoryRecord = {
      ...record,
      id: `PRICE_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
    }
    priceHistory.value.push(newRecord)
    return newRecord
  }

  // 获取价格历史
  const getPriceHistory = (targetId: string, targetType: 'material' | 'product') => {
    return priceHistory.value
      .filter(p => p.targetId === targetId && p.targetType === targetType)
      .sort((a, b) => a.timestamp - b.timestamp)
  }

  // 添加对比方案
  const addComparisonScheme = (scheme: Omit<CalculationScheme, 'id' | 'color'>) => {
    const colors = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399', '#9254DE']
    const newScheme: CalculationScheme = {
      ...scheme,
      id: `SCHEME_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      color: colors[comparisonSchemes.value.length % colors.length],
    }
    comparisonSchemes.value.push(newScheme)
    
    // 记录操作日志
    logsStore.addLog(
      'create',
      'calculation',
      `添加对比方案: ${newScheme.name}`,
      newScheme.id,
      newScheme.name
    )
    
    return newScheme
  }

  // 删除对比方案
  const removeComparisonScheme = (id: string) => {
    const index = comparisonSchemes.value.findIndex(s => s.id === id)
    if (index === -1) return false
    
    const scheme = comparisonSchemes.value[index]
    comparisonSchemes.value.splice(index, 1)
    
    // 记录操作日志
    logsStore.addLog(
      'delete',
      'calculation',
      `移除对比方案: ${scheme.name}`,
      scheme.id,
      scheme.name
    )
    
    return true
  }

  // 清空对比方案
  const clearComparisonSchemes = () => {
    comparisonSchemes.value = []
    
    // 记录操作日志
    logsStore.addLog(
      'delete',
      'calculation',
      '清空所有对比方案'
    )
  }

  // 添加标签
  const addTag = (tag: string) => {
    if (!tags.value.includes(tag)) {
      tags.value.push(tag)
    }
  }

  // 删除标签
  const removeTag = (tag: string) => {
    const index = tags.value.indexOf(tag)
    if (index > -1) {
      tags.value.splice(index, 1)
    }
  }

  // 获取统计数据
  const getStatistics = () => {
    const total = calculationRecords.value.length
    const byType = {
      single: calculationRecords.value.filter(r => r.type === 'single').length,
      combo: calculationRecords.value.filter(r => r.type === 'combo').length,
      break_even: calculationRecords.value.filter(r => r.type === 'break_even').length,
      fixed_cost: calculationRecords.value.filter(r => r.type === 'fixed_cost').length,
    }
    const favorites = calculationRecords.value.filter(r => r.isFavorite).length
    
    return { total, byType, favorites }
  }

  return {
    // State
    calculationRecords,
    priceHistory,
    comparisonSchemes,
    tags,
    loading,
    
    // Getters
    sortedRecords,
    favoriteRecords,
    
    // Actions
    fetchRecords,
    addRecord,
    updateRecord,
    deleteRecord,
    toggleFavorite,
    getRecordById,
    filterRecords,
    addPriceHistory,
    getPriceHistory,
    addComparisonScheme,
    removeComparisonScheme,
    clearComparisonSchemes,
    addTag,
    removeTag,
    getStatistics,
  }
})
