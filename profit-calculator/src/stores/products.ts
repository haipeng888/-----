import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Product, ProductMaterial, Material } from '@/types'
import { useMaterialsStore } from './materials'
import { useDouyinStore } from './douyin'
import { useOperationLogsStore } from './operationLogs'
import { productApi } from '@/api'

// 是否使用后端模式
const USE_BACKEND = import.meta.env.VITE_USE_BACKEND === 'true'

// 缓存有效期（15分钟）
const CACHE_DURATION = 15 * 60 * 1000

export const useProductsStore = defineStore('products', () => {
  // State
  const products = ref<Product[]>([])
  const loading = ref(false)
  const lastFetchTime = ref<number>(0) // 缓存时间戳

  // 日志 store
  const logsStore = useOperationLogsStore()

  // Getters
  const productList = computed(() => products.value)
  
  const activeProducts = computed(() => products.value.filter(p => p.isActive))

  const getProductById = computed(() => (id: string) => {
    return products.value.find(p => p.id === id)
  })

  const getProductsByCategory = computed(() => (category: string) => {
    return products.value.filter(p => p.category === category)
  })

  // 检查缓存是否有效
  const isCacheValid = computed(() => {
    if (products.value.length === 0) return false
    return Date.now() - lastFetchTime.value < CACHE_DURATION
  })

  // 计算产品单位成本
  const calculateUnitCost = (materials: ProductMaterial[]): number => {
    const materialsStore = useMaterialsStore()
    let totalCost = 0
    
    materials.forEach(pm => {
      if (pm.isCostReference) {
        const material = materialsStore.getMaterialById(pm.materialId)
        if (material) {
          totalCost += pm.netQuantity * material.purchasePrice
        }
      }
    })
    
    return Number(totalCost.toFixed(4))
  }

  // Actions
  // 从API获取产品列表（带缓存判断）
  const fetchProducts = async (params?: { category?: string; keyword?: string; isActive?: boolean }, forceRefresh = false) => {
    if (!USE_BACKEND) return

    // 如果缓存有效且不是强制刷新，直接返回
    if (!forceRefresh && isCacheValid.value && products.value.length > 0) {
      console.log('📦 Store: 使用缓存的产品列表')
      return
    }

    loading.value = true
    try {
      const res = await productApi.getList(params)
      if (res.code === 200) {
        // 确保每个产品都有 isActive 字段，默认为 true
        // 同时重新计算 unitCost（因为后端可能没有正确计算）
        products.value = res.data.map((product: Product) => ({
          ...product,
          isActive: product.isActive !== false,
          unitCost: calculateUnitCost(product.materials)
        }))
        lastFetchTime.value = Date.now()
        console.log('✅ Store: 从API获取产品列表:', res.data.length, '条')
      }
    } catch (error) {
      console.error('❌ Store: 获取产品列表失败:', error)
    } finally {
      loading.value = false
    }
  }

  // 强制刷新数据
  const refreshProducts = async (params?: { category?: string; keyword?: string; isActive?: boolean }) => {
    lastFetchTime.value = 0
    await fetchProducts(params, true)
  }

  const addProduct = async (product: Omit<Product, 'createdAt' | 'updatedAt' | 'unitCost'>) => {
    // 如果使用后端，先调用API
    if (USE_BACKEND) {
      const res = await productApi.create(product)
      if (res.code !== 200) {
        throw new Error(res.message)
      }
    }
    
    // 更新本地状态
    const now = Date.now()
    const unitCost = calculateUnitCost(product.materials)

    const newProduct: Product = {
      ...product,
      unitCost,
      createdAt: now,
      updatedAt: now
    }
    products.value.push(newProduct)

    // 记录操作日志
    logsStore.addLog(
      'create',
      'product',
      `新增产品配方: ${newProduct.name}`,
      newProduct.id,
      newProduct.name,
      { category: newProduct.category, unitCost: newProduct.unitCost }
    )

    return newProduct
  }

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    // 如果使用后端，先调用API
    if (USE_BACKEND) {
      const res = await productApi.update(id, updates)
      if (res.code !== 200) {
        throw new Error(res.message)
      }
      // 清除缓存时间戳，下次访问会获取最新数据
      lastFetchTime.value = 0

      // 如果后端同步更新了抖音套餐，刷新抖音套餐数据
      if (res.data?.updatedDouyinPackages > 0) {
        const douyinStore = useDouyinStore()
        await douyinStore.refreshPackages()
      }
    }

    // 更新本地状态
    const index = products.value.findIndex(p => p.id === id)
    if (index !== -1) {
      // 如果更新了配方，重新计算成本
      let unitCost = products.value[index].unitCost
      if (updates.materials) {
        unitCost = calculateUnitCost(updates.materials)
      }

      const updatedProduct = {
        ...products.value[index],
        ...updates,
        unitCost,
        updatedAt: Date.now()
      }
      products.value[index] = updatedProduct

      // 记录操作日志
      logsStore.addLog(
        'update',
        'product',
        `修改产品配方: ${updatedProduct.name}`,
        updatedProduct.id,
        updatedProduct.name,
        updates
      )

      return updatedProduct
    }
    return null
  }

  const deleteProduct = async (id: string) => {
    // 如果使用后端，先调用API
    if (USE_BACKEND) {
      const res = await productApi.delete(id)
      if (res.code !== 200) {
        throw new Error(res.message)
      }
      // 清除缓存时间戳，下次访问会获取最新数据
      lastFetchTime.value = 0
    }
    
    // 更新本地状态
    const index = products.value.findIndex(p => p.id === id)
    if (index !== -1) {
      const deletedProduct = products.value[index]
      products.value.splice(index, 1)

      // 记录操作日志
      logsStore.addLog(
        'delete',
        'product',
        `删除产品配方: ${deletedProduct.name}`,
        deletedProduct.id,
        deletedProduct.name
      )

      return true
    }
    return false
  }

  const toggleProductStatus = async (id: string) => {
    const product = products.value.find(p => p.id === id)
    if (product) {
      // 注意：v-model 已经更新了 isActive，这里直接使用当前值
      const currentStatus = product.isActive
      
      // 如果使用后端，先调用API
      if (USE_BACKEND) {
        const res = await productApi.update(id, { isActive: currentStatus })
        if (res.code !== 200) {
          throw new Error(res.message)
        }
      }
      
      product.updatedAt = Date.now()
      return product
    }
    return null
  }

  // 复制产品
  const copyProduct = async (id: string, newName: string) => {
    // 如果使用后端，先调用API
    if (USE_BACKEND) {
      const res = await productApi.copy(id, newName)
      if (res.code !== 200) {
        throw new Error(res.message)
      }
      // 重新获取列表
      await fetchProducts()
      return res.data
    }
    
    // 本地模式
    const product = products.value.find(p => p.id === id)
    if (product) {
      const now = Date.now()
      const newProduct: Product = {
        ...product,
        id: `COPY_${now}`,
        name: newName,
        createdAt: now,
        updatedAt: now
      }
      products.value.push(newProduct)
      return newProduct
    }
    return null
  }

  // 同步更新所有产品的成本（当原料价格变化时调用）
  const syncAllProductCosts = () => {
    products.value.forEach(product => {
      product.unitCost = calculateUnitCost(product.materials)
      product.updatedAt = Date.now()
    })
  }

  // 初始化示例数据（仅本地模式）
  const initSampleData = () => {
    if (USE_BACKEND) return // 后端模式下不初始化示例数据
    
    if (products.value.length === 0) {
      const materialsStore = useMaterialsStore()
      
      // 确保原料数据已初始化
      if (materialsStore.materials.length === 0) {
        materialsStore.initSampleData()
      }

      const sampleProducts: Omit<Product, 'createdAt' | 'updatedAt' | 'unitCost'>[] = [
        {
          id: '18559694209',
          name: '奥尔良鸡肉卷',
          category: 'wrap',
          materials: [
            { materialId: 'BLJ00018', materialName: '70-80腿肉', netQuantity: 1.5, grossQuantity: 1.5, isCostReference: true },
            { materialId: 'BLJ00019', materialName: '面饼', netQuantity: 1, grossQuantity: 1, isCostReference: true },
            { materialId: 'BLJ00021', materialName: '生菜', netQuantity: 20, grossQuantity: 20, isCostReference: true },
            { materialId: 'BLJ00091', materialName: '不老基沙拉酱/S', netQuantity: 10, grossQuantity: 10, isCostReference: true },
            { materialId: 'BLJ00098', materialName: '鸡肉卷通用纸/S', netQuantity: 1, grossQuantity: 1, isCostReference: true },
          ],
          isActive: true
        }
      ]
      
      sampleProducts.forEach(p => {
        const now = Date.now()
        const unitCost = calculateUnitCost(p.materials)
        products.value.push({ ...p, unitCost, createdAt: now, updatedAt: now })
      })
    }
  }

  return {
    products,
    productList,
    activeProducts,
    getProductById,
    getProductsByCategory,
    calculateUnitCost,
    loading,
    lastFetchTime,
    isCacheValid,
    fetchProducts,
    refreshProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleProductStatus,
    copyProduct,
    syncAllProductCosts,
    initSampleData
  }
}, {
  persist: {
    key: 'products-store',
    paths: ['products', 'lastFetchTime'] // 只持久化数据和缓存时间戳
  }
})
