// 全局类型声明文件

// 修复 element-plus locale 模块声明
declare module 'element-plus/dist/locale/zh-cn.mjs' {
  const zhCn: any
  export default zhCn
}

// API响应类型
declare interface ApiResponse<T = any> {
  code: number
  message: string
  data: T
}

// 通用列表响应
declare interface ListResponse<T = any> {
  list: T[]
  total: number
}

// 扩展 Window 接口
declare global {
  interface Window {
    [key: string]: any
  }
}

export {}
