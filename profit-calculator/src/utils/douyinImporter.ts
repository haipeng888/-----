import * as XLSX from 'xlsx'
import type { DouyinPackage } from '@/types/douyin'

export interface DouyinParseResult {
  packages: Partial<DouyinPackage>[]
  errors: string[]
}

/**
 * 解析抖音商品Excel文件
 */
export const parseDouyinExcel = (file: File): Promise<DouyinParseResult> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result
        const workbook = XLSX.read(data, { type: 'binary' })
        const firstSheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[firstSheetName]
        
        // 转换为JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][]
        
        if (jsonData.length < 2) {
          resolve({ packages: [], errors: ['Excel文件为空或格式不正确'] })
          return
        }
        
        // 解析表头
        const headers = jsonData[0]
        
        // 查找列索引
        const columnMap = {
          name: findColumnIndex(headers, ['商品名称']),
          id: findColumnIndex(headers, ['商品ID']),
          platformCouponId: findColumnIndex(headers, ['商家平台券ID']),
          salePrice: findColumnIndex(headers, ['售价']),
          originalPrice: findColumnIndex(headers, ['商品总价', '商品划线价']),
          promotionalPrice: findColumnIndex(headers, ['商促价']),
          stock: findColumnIndex(headers, ['已售券数/库存']),
          channel: findColumnIndex(headers, ['投放渠道']),
          saleStartTime: findColumnIndex(headers, ['售卖开始时间']),
          saleEndTime: findColumnIndex(headers, ['售卖结束时间']),
          status: findColumnIndex(headers, ['商品状态']),
          merchantId: findColumnIndex(headers, ['商品归属户']),
          merchantName: findColumnIndex(headers, ['归属户名称']),
          type: findColumnIndex(headers, ['商品类型']),
          storeCount: findColumnIndex(headers, ['适用门店数']),
          couponType: findColumnIndex(headers, ['券码类型']),
          availableDays: findColumnIndex(headers, ['可用日期']),
          unavailableDays: findColumnIndex(headers, ['不可用日期']),
          availableHours: findColumnIndex(headers, ['每日可用时段']),
        }
        
        const errors: string[] = []
        const packages: Partial<DouyinPackage>[] = []
        
        // 解析数据行
        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i]
          if (row.length === 0) continue
          
          try {
            const pkg: Partial<DouyinPackage> = {
              name: getCellValue(row, columnMap.name) || '',
              id: getCellValue(row, columnMap.id) || '',
              platformCouponId: getCellValue(row, columnMap.platformCouponId) || '',
              salePrice: parsePrice(getCellValue(row, columnMap.salePrice)),
              originalPrice: parsePrice(getCellValue(row, columnMap.originalPrice)),
              promotionalPrice: parsePrice(getCellValue(row, columnMap.promotionalPrice)),
              stock: getCellValue(row, columnMap.stock) || '',
              channel: getCellValue(row, columnMap.channel) || '',
              saleStartTime: getCellValue(row, columnMap.saleStartTime) || '',
              saleEndTime: getCellValue(row, columnMap.saleEndTime) || '',
              status: getCellValue(row, columnMap.status) || '',
              merchantId: getCellValue(row, columnMap.merchantId) || '',
              merchantName: getCellValue(row, columnMap.merchantName) || '',
              type: getCellValue(row, columnMap.type) || '',
              storeCount: parseInt(getCellValue(row, columnMap.storeCount)) || 0,
              couponType: getCellValue(row, columnMap.couponType) || '',
              availableDays: getCellValue(row, columnMap.availableDays) || '',
              unavailableDays: getCellValue(row, columnMap.unavailableDays) || '',
              availableHours: getCellValue(row, columnMap.availableHours) || '',
              linkedProducts: [],
            }
            
            // 验证必填字段
            if (!pkg.name) {
              errors.push(`第${i + 1}行: 商品名称为空`)
              continue
            }
            if (!pkg.id) {
              errors.push(`第${i + 1}行: 商品ID为空`)
              continue
            }
            
            packages.push(pkg)
          } catch (error) {
            errors.push(`第${i + 1}行: 解析失败`)
          }
        }
        
        resolve({ packages, errors })
      } catch (error) {
        reject(new Error('解析Excel文件失败'))
      }
    }
    
    reader.onerror = () => {
      reject(new Error('读取文件失败'))
    }
    
    reader.readAsBinaryString(file)
  })
}

/**
 * 查找列索引
 */
const findColumnIndex = (headers: any[], possibleNames: string[]): number => {
  for (let i = 0; i < headers.length; i++) {
    const header = String(headers[i] || '').trim()
    for (const name of possibleNames) {
      if (header.includes(name)) {
        return i
      }
    }
  }
  return -1
}

/**
 * 获取单元格值
 */
const getCellValue = (row: any[], index: number): string => {
  if (index < 0 || index >= row.length) return ''
  return String(row[index] || '').trim()
}

/**
 * 解析价格（去除单位并转换为数字）
 */
const parsePrice = (value: string): number => {
  if (!value) return 0
  // 去除单位（元、¥等）
  const cleanValue = value.replace(/[元¥,\s]/g, '')
  const num = parseFloat(cleanValue)
  return isNaN(num) ? 0 : num
}

/**
 * 验证抖音套餐数据
 */
export const validateDouyinPackage = (pkg: Partial<DouyinPackage>): string[] => {
  const errors: string[] = []
  
  if (!pkg.name) errors.push('商品名称不能为空')
  if (!pkg.id) errors.push('商品ID不能为空')
  if (pkg.salePrice === undefined || pkg.salePrice < 0) errors.push('售价格式不正确')
  if (!pkg.channel) errors.push('投放渠道不能为空')
  
  return errors
}

/**
 * 生成导入预览数据
 */
export const generateImportPreview = (packages: Partial<DouyinPackage>[]) => {
  return {
    total: packages.length,
    valid: packages.filter(p => validateDouyinPackage(p).length === 0).length,
    invalid: packages.filter(p => validateDouyinPackage(p).length > 0).length,
  }
}
