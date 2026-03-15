import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Material } from '@/types'
import { materialApi } from '@/api'
import { useOperationLogsStore } from '@/stores/operationLogs'

// 是否使用后端模式
const USE_BACKEND = import.meta.env.VITE_USE_BACKEND === 'true'

// 缓存有效期（15分钟）
const CACHE_DURATION = 15 * 60 * 1000

export const useMaterialsStore = defineStore('materials', () => {
  // State
  const materials = ref<Material[]>([])
  const loading = ref(false)
  const lastFetchTime = ref<number>(0) // 缓存时间戳

  // Getters
  const materialList = computed(() => materials.value)
  
  const getMaterialById = computed(() => (id: string) => {
    return materials.value.find(m => m.id === id)
  })

  const getMaterialsByCategory = computed(() => (category: string) => {
    return materials.value.filter(m => m.category === category)
  })

  const materialCategories = computed(() => {
    const categories = new Set(materials.value.map(m => m.category))
    return Array.from(categories)
  })

  // 检查缓存是否有效
  const isCacheValid = computed(() => {
    if (materials.value.length === 0) return false
    return Date.now() - lastFetchTime.value < CACHE_DURATION
  })

  // Actions
  // 从API获取原料列表（带缓存判断）
  const fetchMaterials = async (params?: { category?: string; keyword?: string }, forceRefresh = false) => {
    if (!USE_BACKEND) return
    
    // 如果缓存有效且不是强制刷新，直接返回
    if (!forceRefresh && isCacheValid.value && materials.value.length > 0) {
      console.log('📦 Store: 使用缓存的原料列表')
      return
    }
    
    loading.value = true
    try {
      const res = await materialApi.getList(params)
      if (res.code === 200) {
        materials.value = res.data
        lastFetchTime.value = Date.now()
        console.log('✅ Store: 从API获取原料列表:', res.data.length, '条')
      }
    } catch (error) {
      console.error('❌ Store: 获取原料列表失败:', error)
    } finally {
      loading.value = false
    }
  }

  // 强制刷新数据
  const refreshMaterials = async (params?: { category?: string; keyword?: string }) => {
    lastFetchTime.value = 0
    await fetchMaterials(params, true)
  }

  const addMaterial = async (material: Omit<Material, 'createdAt' | 'updatedAt'>) => {
    // 如果使用后端，先调用API
    if (USE_BACKEND) {
      const res = await materialApi.create(material)
      if (res.code !== 200) {
        throw new Error(res.message)
      }
    }
    
    // 更新本地状态
    const now = Date.now()
    const newMaterial: Material = {
      ...material,
      createdAt: now,
      updatedAt: now
    }
    materials.value.push(newMaterial)
    return newMaterial
  }

  const updateMaterial = async (id: string, updates: Partial<Material>) => {
    const logsStore = useOperationLogsStore()
    const oldMaterial = materials.value.find(m => m.id === id)
    
    // 如果使用后端，先调用API
    if (USE_BACKEND) {
      const res = await materialApi.update(id, updates)
      if (res.code !== 200) {
        throw new Error(res.message)
      }
      // 清除缓存时间戳，下次访问会获取最新数据
      lastFetchTime.value = 0
    }
    
    // 更新本地状态
    const index = materials.value.findIndex(m => m.id === id)
    if (index !== -1) {
      const updatedMaterial = {
        ...materials.value[index],
        ...updates,
        updatedAt: Date.now()
      }
      materials.value[index] = updatedMaterial
      
      // 记录操作日志
      const isPriceUpdate = updates.purchasePrice !== undefined && oldMaterial
      logsStore.addLog(
        'update',
        'material',
        isPriceUpdate 
          ? `修改原料 "${updatedMaterial.name}" (${id}) 价格`
          : `修改原料 "${updatedMaterial.name}" (${id})`,
        id,
        updatedMaterial.name,
        {
          oldPrice: oldMaterial?.purchasePrice,
          newPrice: updates.purchasePrice,
          oldBulkPurchasePrice: oldMaterial?.bulkPurchasePrice,
          newBulkPurchasePrice: updates.bulkPurchasePrice,
          bulkQuantity: oldMaterial?.bulkQuantity,
          updates
        }
      )
      
      return updatedMaterial
    }
    return null
  }

  const deleteMaterial = async (id: string) => {
    // 如果使用后端，先调用API
    if (USE_BACKEND) {
      const res = await materialApi.delete(id)
      if (res.code !== 200) {
        throw new Error(res.message)
      }
    }
    
    // 更新本地状态
    const index = materials.value.findIndex(m => m.id === id)
    if (index !== -1) {
      materials.value.splice(index, 1)
      return true
    }
    return false
  }

  const updateMaterialPrice = async (id: string, newPrice: number) => {
    return updateMaterial(id, { purchasePrice: newPrice })
  }

  // 批量更新价格（按分类）
  const batchUpdatePriceByCategory = async (category: string, rate: number) => {
    // 如果使用后端，先调用API
    if (USE_BACKEND) {
      const res = await materialApi.batchUpdatePrice(category, rate)
      if (res.code !== 200) {
        throw new Error(res.message)
      }
      // 重新获取数据
      await fetchMaterials()
      return
    }
    
    // 本地模式
    materials.value.forEach(material => {
      if (material.category === category) {
        material.purchasePrice = Number((material.purchasePrice * (1 + rate / 100)).toFixed(4))
        material.updatedAt = Date.now()
      }
    })
  }

  // 初始化示例数据（仅本地模式）
  const initSampleData = () => {
    if (USE_BACKEND) return // 后端模式下不初始化示例数据
    
    if (materials.value.length === 0) {
      const sampleMaterials: Omit<Material, 'createdAt' | 'updatedAt'>[] = [
        { id: 'BLJ00018', name: '70-80腿肉', category: 'meat', unit: 'g', purchasePrice: 0.025, yieldRate: 100 },
        { id: 'BLJ00019', name: '面饼', category: 'packaging', unit: '个', purchasePrice: 0.8, yieldRate: 100 },
        { id: 'BLJ00021', name: '生菜', category: 'vegetable', unit: 'g', purchasePrice: 0.008, yieldRate: 100 },
        { id: 'BLJ00091', name: '不老基沙拉酱/S', category: 'sauce', unit: 'g', purchasePrice: 0.015, yieldRate: 100 },
        { id: 'BLJ00093', name: '千岛酱', category: 'sauce', unit: 'g', purchasePrice: 0.018, yieldRate: 100 },
        { id: 'BLJ00098', name: '鸡肉卷通用纸/S', category: 'packaging', unit: '个', purchasePrice: 0.15, yieldRate: 100 },
      ]
      sampleMaterials.forEach(m => {
        const now = Date.now()
        materials.value.push({ ...m, createdAt: now, updatedAt: now })
      })
    }
  }

  return {
    materials,
    materialList,
    getMaterialById,
    getMaterialsByCategory,
    materialCategories,
    loading,
    lastFetchTime,
    isCacheValid,
    fetchMaterials,
    refreshMaterials,
    addMaterial,
    updateMaterial,
    deleteMaterial,
    updateMaterialPrice,
    batchUpdatePriceByCategory,
    initSampleData
  }
}, {
  persist: {
    key: 'materials-store',
    paths: ['materials', 'lastFetchTime'] // 只持久化数据和缓存时间戳
  }
})
