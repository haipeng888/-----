import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { DouyinPackage, DouyinPackageFilter, DouyinImportHistory } from '@/types/douyin'
import { useOperationLogsStore } from './operationLogs'
import { douyinApi } from '@/api'

// 是否使用后端模式
const USE_BACKEND = import.meta.env.VITE_USE_BACKEND === 'true'

// 缓存有效期（15分钟）
const CACHE_DURATION = 15 * 60 * 1000

export const useDouyinStore = defineStore('douyin', () => {
  // 抖音套餐列表
  const packages = ref<DouyinPackage[]>([])
  
  // 导入历史
  const importHistory = ref<DouyinImportHistory[]>([])
  
  // 日志 store
  const logsStore = useOperationLogsStore()
  
  // 加载状态
  const loading = ref(false)
  
  // 缓存时间戳
  const lastFetchTime = ref<number>(0)

  // 计算属性：按时间倒序排列的套餐
  const sortedPackages = computed(() => {
    return [...packages.value].sort((a, b) => b.createdAt - a.createdAt)
  })

  // 计算属性：在线的套餐
  const onlinePackages = computed(() => {
    return packages.value.filter(p => p.status === '在线')
  })

  // 检查缓存是否有效
  const isCacheValid = computed(() => {
    if (packages.value.length === 0) return false
    return Date.now() - lastFetchTime.value < CACHE_DURATION
  })

  // 生成唯一ID
  const generateId = () => {
    return `DY_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  // 从API获取套餐列表（带缓存判断）
  const fetchPackages = async (params?: { keyword?: string; status?: string; channel?: string }, forceRefresh = false) => {
    if (!USE_BACKEND) return

    // 如果缓存有效且不是强制刷新，直接返回
    if (!forceRefresh && isCacheValid.value && packages.value.length > 0) {
      console.log('📦 Store: 使用缓存的抖音套餐列表')
      return
    }

    loading.value = true
    try {
      // 传入较大的pageSize以获取所有数据
      const res = await douyinApi.getPackages({ ...params, page: 1, pageSize: 1000 })
      if (res.code === 200) {
        packages.value = res.data.list
        lastFetchTime.value = Date.now()
        console.log('✅ Store: 从API获取抖音套餐:', res.data.list.length, '条')
      }
    } catch (error) {
      console.error('❌ Store: 获取抖音套餐失败:', error)
    } finally {
      loading.value = false
    }
  }

  // 强制刷新数据
  const refreshPackages = async (params?: { keyword?: string; status?: string; channel?: string }) => {
    lastFetchTime.value = 0
    await fetchPackages(params, true)
  }

  // 添加抖音套餐
  const addPackage = (pkg: Partial<DouyinPackage>) => {
    const newPackage: DouyinPackage = {
      ...pkg,
      id: pkg.id || generateId(),
      createdAt: pkg.createdAt || Date.now(),
      updatedAt: pkg.updatedAt || Date.now(),
    } as DouyinPackage
    packages.value.push(newPackage)

    // 记录操作日志
    logsStore.addLog(
      'create',
      'douyin',
      `导入抖音套餐: ${newPackage.name}`,
      newPackage.id,
      newPackage.name,
      { salePrice: newPackage.salePrice, channel: newPackage.channel }
    )

    return newPackage
  }

  // 批量添加抖音套餐
  const addPackages = (pkgs: Omit<DouyinPackage, 'id' | 'createdAt' | 'updatedAt'>[]) => {
    const newPackages: DouyinPackage[] = []
    pkgs.forEach(pkg => {
      const newPackage = addPackage(pkg)
      newPackages.push(newPackage)
    })
    return newPackages
  }

  // 更新抖音套餐
  const updatePackage = (id: string, updates: Partial<DouyinPackage>) => {
    const index = packages.value.findIndex(p => p.id === id)
    if (index === -1) return null
    
    const oldPackage = packages.value[index]
    const updatedPackage = {
      ...oldPackage,
      ...updates,
      updatedAt: Date.now(),
    }
    packages.value[index] = updatedPackage
    
    // 记录操作日志
    logsStore.addLog(
      'update',
      'douyin',
      `更新抖音套餐: ${updatedPackage.name}`,
      updatedPackage.id,
      updatedPackage.name,
      updates
    )
    
    return updatedPackage
  }

  // 删除抖音套餐
  const deletePackage = (id: string) => {
    const index = packages.value.findIndex(p => p.id === id)
    if (index === -1) return false
    
    const pkg = packages.value[index]
    packages.value.splice(index, 1)
    
    // 记录操作日志
    logsStore.addLog(
      'delete',
      'douyin',
      `删除抖音套餐: ${pkg.name}`,
      pkg.id,
      pkg.name
    )
    
    return true
  }

  // 根据ID获取套餐
  const getPackageById = (id: string) => {
    return packages.value.find(p => p.id === id)
  }

  // 关联本地产品
  const linkProduct = (packageId: string, productId: string, productName: string, quantity: number, unitCost: number) => {
    const pkg = getPackageById(packageId)
    if (!pkg) return null
    
    const existingIndex = pkg.linkedProducts.findIndex(lp => lp.productId === productId)
    if (existingIndex > -1) {
      // 更新已有产品
      pkg.linkedProducts[existingIndex] = { productId, productName, quantity, unitCost }
    } else {
      // 添加新产品
      pkg.linkedProducts.push({ productId, productName, quantity, unitCost })
    }
    
    pkg.updatedAt = Date.now()
    
    // 记录操作日志
    logsStore.addLog(
      'update',
      'douyin',
      `关联产品到抖音套餐: ${pkg.name} - ${productName}`,
      pkg.id,
      pkg.name,
      { productId, productName, quantity }
    )
    
    return pkg
  }

  // 移除关联的产品
  const unlinkProduct = (packageId: string, productId: string) => {
    const pkg = getPackageById(packageId)
    if (!pkg) return false
    
    const index = pkg.linkedProducts.findIndex(lp => lp.productId === productId)
    if (index > -1) {
      const productName = pkg.linkedProducts[index].productName
      pkg.linkedProducts.splice(index, 1)
      pkg.updatedAt = Date.now()
      
      // 记录操作日志
      logsStore.addLog(
        'update',
        'douyin',
        `从抖音套餐移除产品: ${pkg.name} - ${productName}`,
        pkg.id,
        pkg.name,
        { productId, productName }
      )
      
      return true
    }
    return false
  }

  // 筛选套餐
  const filterPackages = (filter: DouyinPackageFilter) => {
    return packages.value.filter(pkg => {
      // 关键词筛选
      if (filter.keyword) {
        const keyword = filter.keyword.toLowerCase()
        const matchName = pkg.name.toLowerCase().includes(keyword)
        const matchId = pkg.id.toLowerCase().includes(keyword)
        if (!matchName && !matchId) return false
      }
      
      // 状态筛选
      if (filter.status && pkg.status !== filter.status) return false
      
      // 渠道筛选
      if (filter.channel && pkg.channel !== filter.channel) return false
      
      // 价格范围筛选
      if (filter.minPrice !== undefined && pkg.salePrice < filter.minPrice) return false
      if (filter.maxPrice !== undefined && pkg.salePrice > filter.maxPrice) return false
      
      return true
    })
  }

  // 添加导入历史
  const addImportHistory = (history: Omit<DouyinImportHistory, 'id' | 'timestamp'>) => {
    const newHistory: DouyinImportHistory = {
      ...history,
      id: `DY_IMPORT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
    }
    importHistory.value.push(newHistory)
    return newHistory
  }

  // 计算套餐总成本
  const calculatePackageCost = (packageId: string) => {
    const pkg = getPackageById(packageId)
    if (!pkg || !pkg.linkedProducts) return 0
    
    return pkg.linkedProducts.reduce((sum, lp) => sum + (lp.unitCost || 0) * (lp.quantity || 0), 0)
  }

  // 计算套餐毛利
  const calculatePackageProfit = (packageId: string) => {
    const pkg = getPackageById(packageId)
    if (!pkg) return { profit: 0, profitRate: 0, cost: 0 }
    
    const cost = calculatePackageCost(packageId)
    const profit = (pkg.salePrice || 0) - cost
    const profitRate = pkg.salePrice > 0 ? (profit / pkg.salePrice) * 100 : 0
    
    return { profit, profitRate, cost }
  }

  // 获取统计
  const getStatistics = () => {
    const total = packages.value.length
    const online = packages.value.filter(p => p.status === '在线').length
    const offline = packages.value.filter(p => p.status === '下线').length
    const byChannel = {
      live: packages.value.filter(p => p.channel === '仅直播间展示').length,
      online: packages.value.filter(p => p.channel === '仅线上售卖').length,
      all: packages.value.filter(p => p.channel === '全渠道').length,
    }
    
    return { total, online, offline, byChannel }
  }

  return {
    // State
    packages,
    importHistory,
    loading,
    lastFetchTime,
    
    // Getters
    sortedPackages,
    onlinePackages,
    isCacheValid,
    
    // Actions
    fetchPackages,
    refreshPackages,
    addPackage,
    addPackages,
    updatePackage,
    deletePackage,
    getPackageById,
    linkProduct,
    unlinkProduct,
    filterPackages,
    addImportHistory,
    calculatePackageCost,
    calculatePackageProfit,
    getStatistics,
  }
}, {
  persist: {
    key: 'douyin-store',
    paths: ['packages', 'importHistory', 'lastFetchTime'] // 持久化数据、导入历史和缓存时间戳
  }
})
