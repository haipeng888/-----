import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { OperationLog, ImportHistory, OperationType, TargetType } from '@/types/operation'
import { logApi } from '@/api/backend'
import { useCalculationsStore } from './calculations'
import { useMaterialsStore } from './materials'
import { useProductsStore } from './products'
import { useDouyinStore } from './douyin'

export const useOperationLogsStore = defineStore('operationLogs', () => {
  // State
  const operationLogs = ref<OperationLog[]>([])
  const importHistory = ref<ImportHistory[]>([])
  const currentOperator = ref<string>('管理员') // 默认操作人，可在设置中修改

  // Getters
  const logs = computed(() => operationLogs.value)
  const imports = computed(() => importHistory.value)
  const operator = computed(() => currentOperator.value)

  // 获取最近的日志
  const recentLogs = computed(() => {
    return [...operationLogs.value]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 50)
  })

  // 获取最近的导入记录
  const recentImports = computed(() => {
    return [...importHistory.value]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 20)
  })

  // Actions
  // 设置当前操作人
  const setOperator = (name: string) => {
    currentOperator.value = name
  }

  // 添加操作日志（同步到后端）
  const addLog = async (
    type: OperationType,
    targetType: TargetType,
    description: string,
    targetId?: string,
    targetName?: string,
    details?: any
  ) => {
    const log: OperationLog = {
      id: `LOG_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      operator: currentOperator.value,
      type,
      targetType,
      targetId,
      targetName,
      description,
      details
    }
    
    // 先添加到本地
    operationLogs.value.push(log)
    
    // 限制日志数量，防止存储过大
    if (operationLogs.value.length > 500) {
      operationLogs.value = operationLogs.value.slice(-500)
    }
    
    // 同步到后端
    try {
      await logApi.saveOperationLog(log)
    } catch (error) {
      console.error('保存操作日志到后端失败:', error)
    }
  }

  // 添加入口历史记录
  const addImportHistory = (
    fileName: string,
    materialCount: number,
    productCount: number,
    importMode: string,
    status: 'success' | 'partial' | 'failed',
    errors: string[]
  ) => {
    const history: ImportHistory = {
      id: `IMPORT_${Date.now()}`,
      timestamp: Date.now(),
      operator: currentOperator.value,
      fileName,
      materialCount,
      productCount,
      importMode,
      status,
      errors
    }
    importHistory.value.push(history)
    
    // 同时添加一条操作日志
    addLog(
      'import',
      'system',
      `导入Excel文件"${fileName}"，成功导入${materialCount}个原料和${productCount}个产品`,
      undefined,
      fileName,
      { materialCount, productCount, importMode, status, errors }
    )
  }

  // 从后端加载操作日志
  const loadLogsFromBackend = async (params?: {
    type?: string
    targetType?: string
    keyword?: string
    page?: number
    pageSize?: number
  }) => {
    try {
      const response = await logApi.getOperationLogs(params)
      if (response.code === 200 && response.data) {
        operationLogs.value = response.data.list || []
        return response.data
      }
    } catch (error) {
      console.error('从后端加载操作日志失败:', error)
    }
    return null
  }

  // 从后端加载导入历史
  const loadImportHistoryFromBackend = async () => {
    try {
      const response = await logApi.getImportHistory()
      if (response.code === 200 && response.data) {
        importHistory.value = response.data
      }
    } catch (error) {
      console.error('从后端加载导入历史失败:', error)
    }
  }

  // 清空日志（同步到后端）
  const clearLogs = async () => {
    operationLogs.value = []
    try {
      await logApi.clearOperationLogs()
    } catch (error) {
      console.error('清空后端操作日志失败:', error)
    }
  }

  // 清空导入历史（同步到后端）
  const clearImportHistory = async () => {
    importHistory.value = []
    try {
      await logApi.clearImportHistory()
    } catch (error) {
      console.error('清空后端导入历史失败:', error)
    }
  }

  // 获取某对象的修改历史
  const getTargetLogs = (targetType: TargetType, targetId: string) => {
    return operationLogs.value
      .filter(log => log.targetType === targetType && log.targetId === targetId)
      .sort((a, b) => b.timestamp - a.timestamp)
  }

  return {
    operationLogs,
    importHistory,
    currentOperator,
    logs,
    imports,
    operator,
    recentLogs,
    recentImports,
    setOperator,
    addLog,
    addImportHistory,
    clearLogs,
    clearImportHistory,
    getTargetLogs,
    loadLogsFromBackend,
    loadImportHistoryFromBackend
  }
})
