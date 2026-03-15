import * as XLSX from 'xlsx'
import type { Material, Product, ProductMaterial } from '@/types'

// 导入结果
interface ImportResult {
  materials: Material[]
  products: Product[]
  errors: string[]
}

// 解析Excel文件
export const parseExcelFile = (file: File): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result
        const workbook = XLSX.read(data, { type: 'binary' })
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
        const jsonData = XLSX.utils.sheet_to_json(firstSheet)
        resolve(jsonData)
      } catch (error) {
        reject(new Error('Excel解析失败'))
      }
    }
    
    reader.onerror = () => {
      reject(new Error('文件读取失败'))
    }
    
    reader.readAsBinaryString(file)
  })
}

// 从BOM数据提取原料档案
export const extractMaterials = (bomData: any[]): Material[] => {
  const materialMap = new Map<string, Material>()
  
  bomData.forEach((row) => {
    // 使用实际的列名
    const materialId = row['物料/半成品编码']?.toString().trim()
    const materialName = row['物料/半成品名称']?.toString().trim()
    
    if (!materialId || !materialName) {
      return
    }
    
    // 如果原料已存在，跳过
    if (materialMap.has(materialId)) {
      return
    }
    
    // 自动分类（根据物料名称关键词）
    const category = autoCategorize(materialName)
    
    const material: Material = {
      id: materialId,
      name: materialName,
      category: category,
      unit: 'g', // 默认单位
      purchasePrice: 0, // 需要手动设置价格
      yieldRate: 100,
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
    
    materialMap.set(materialId, material)
  })
  
  return Array.from(materialMap.values())
}

// 从BOM数据提取产品配方
export const extractProducts = (bomData: any[]): Product[] => {
  const productMap = new Map<string, Product>()
  
  bomData.forEach((row) => {
    // 使用实际的列名
    const productId = row['商品SPUID']?.toString().trim()
    const productName = row['商品名称']?.toString().trim()
    
    if (!productId || !productName) {
      return
    }
    
    // 获取或创建产品
    let product = productMap.get(productId)
    if (!product) {
      product = {
        id: productId,
        name: productName,
        category: autoCategorizeProduct(productName),
        materials: [],
        unitCost: 0,
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      }
      productMap.set(productId, product)
    }
    
    // 添加配方明细
    const materialId = row['物料/半成品编码']?.toString().trim()
    const materialName = row['物料/半成品名称']?.toString().trim()
    const netQuantity = parseFloat(row['净料量']) || 0
    const grossQuantity = parseFloat(row['毛料量']) || netQuantity
    // 计为参考成本：默认为true，只有明确为"否"时才为false
    const costRefValue = row['计为参考成本']?.toString().trim()
    const isCostReference = costRefValue !== '否' && costRefValue !== '0' && costRefValue !== 'false'
    
    if (materialId && materialName) {
      const productMaterial: ProductMaterial = {
        materialId,
        materialName,
        netQuantity,
        grossQuantity,
        isCostReference
      }
      product.materials.push(productMaterial)
    }
  })
  
  return Array.from(productMap.values())
}

// 自动分类原料
const autoCategorize = (materialName: string): string => {
  const name = materialName.toLowerCase()
  
  // 肉类关键词
  if (name.includes('肉') || name.includes('腿') || name.includes('鸡') || 
      name.includes('鱼') || name.includes('虾') || name.includes('牛')) {
    return 'meat'
  }
  
  // 蔬菜关键词
  if (name.includes('菜') || name.includes('生菜') || name.includes('甘蓝') || 
      name.includes('洋葱') || name.includes('番茄')) {
    return 'vegetable'
  }
  
  // 酱料关键词
  if (name.includes('酱') || name.includes('沙拉') || name.includes('千岛') || 
      name.includes('芥末') || name.includes('蜂蜜')) {
    return 'sauce'
  }
  
  // 腌料关键词
  if (name.includes('腌料') || name.includes('腌') || name.includes('粉')) {
    return 'seasoning'
  }
  
  // 包材关键词
  if (name.includes('纸') || name.includes('袋') || name.includes('盒') || 
      name.includes('面团') || name.includes('面饼') || name.includes('包装')) {
    return 'packaging'
  }
  
  // 默认分类
  return 'consumable'
}

// 自动分类产品
const autoCategorizeProduct = (productName: string): string => {
  const name = productName.toLowerCase()
  
  if (name.includes('汉堡')) {
    return 'burger'
  }
  
  if (name.includes('卷') || name.includes('鸡肉卷')) {
    return 'wrap'
  }
  
  if (name.includes('套餐') || name.includes('组合')) {
    return 'combo'
  }
  
  if (name.includes('饮') || name.includes('可乐') || name.includes('汁')) {
    return 'drink'
  }
  
  return 'snack'
}

// 完整导入流程
export const importFromExcel = async (file: File): Promise<ImportResult> => {
  const errors: string[] = []
  
  try {
    // 1. 解析Excel
    const bomData = await parseExcelFile(file)
    
    if (bomData.length === 0) {
      errors.push('Excel文件为空或格式不正确')
      return { materials: [], products: [], errors }
    }
    
    // 调试：打印第一行数据，查看实际列名
    console.log('Excel第一行数据:', bomData[0])
    console.log('所有列名:', Object.keys(bomData[0]))
    
    // 2. 提取原料
    const materials = extractMaterials(bomData)
    
    // 3. 提取产品
    const products = extractProducts(bomData)
    
    return { materials, products, errors }
  } catch (error) {
    errors.push(error instanceof Error ? error.message : '未知错误')
    return { materials: [], products: [], errors }
  }
}

// 验证导入数据
export const validateImportData = (
  materials: Material[],
  products: Product[],
  existingMaterials: Material[],
  existingProducts: Product[]
): { valid: boolean; warnings: string[] } => {
  const warnings: string[] = []
  
  // 检查重复原料
  materials.forEach((material) => {
    if (existingMaterials.some((m) => m.id === material.id)) {
      warnings.push(`原料 "${material.name}" (${material.id}) 已存在，将被覆盖`)
    }
  })
  
  // 检查重复产品
  products.forEach((product) => {
    if (existingProducts.some((p) => p.id === product.id)) {
      warnings.push(`产品 "${product.name}" (${product.id}) 已存在，将被覆盖`)
    }
  })
  
  // 检查原料价格（导入的原料默认价格为0）
  const zeroPriceMaterials = materials.filter((m) => m.purchasePrice === 0)
  if (zeroPriceMaterials.length > 0) {
    warnings.push(`${zeroPriceMaterials.length} 个原料未设置价格，导入后请手动设置`)
  }
  
  return { valid: warnings.length === 0, warnings }
}
