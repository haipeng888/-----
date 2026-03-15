// 操作类型
export type OperationType = 
  | 'create'    // 创建
  | 'update'    // 更新
  | 'delete'    // 删除
  | 'import'    // 导入
  | 'export'    // 导出
  | 'calculate' // 计算

// 操作对象类型
export type TargetType = 'material' | 'product' | 'douyin' | 'system'

// 操作日志
export interface OperationLog {
  id: string           // 唯一ID
  timestamp: number    // 操作时间
  operator: string     // 操作人
  type: OperationType  // 操作类型
  targetType: TargetType // 操作对象类型
  targetId?: string    // 操作对象ID
  targetName?: string  // 操作对象名称
  description: string  // 操作描述
  details?: any        // 详细数据（可选）
}

// 导入历史记录
export interface ImportHistory {
  id: string
  timestamp: number
  operator: string
  fileName: string
  materialCount: number
  productCount: number
  importMode: string
  status: 'success' | 'partial' | 'failed'
  errors: string[]
}
