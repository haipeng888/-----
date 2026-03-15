// HTTP 请求工具 - 用于后端模式

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

// 请求拦截器
const requestInterceptor = (config: RequestInit): RequestInit => {
  // 可以在这里添加认证token等
  return {
    ...config,
    headers: {
      'Content-Type': 'application/json',
      ...config.headers
    }
  }
}

// 响应拦截器
const responseInterceptor = async (response: Response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: '请求失败' }))
    throw new Error(error.message || `HTTP ${response.status}`)
  }
  return response.json()
}

// GET 请求
export const httpGet = async <T>(url: string, params?: Record<string, any>): Promise<T> => {
  const queryString = params
    ? '?' + new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString()
    : ''
  
  const response = await fetch(`${BASE_URL}${url}${queryString}`, requestInterceptor({
    method: 'GET'
  }))
  
  return responseInterceptor(response)
}

// POST 请求
export const httpPost = async <T>(url: string, data?: any): Promise<T> => {
  const response = await fetch(`${BASE_URL}${url}`, requestInterceptor({
    method: 'POST',
    body: JSON.stringify(data)
  }))
  
  return responseInterceptor(response)
}

// PUT 请求
export const httpPut = async <T>(url: string, data?: any): Promise<T> => {
  const response = await fetch(`${BASE_URL}${url}`, requestInterceptor({
    method: 'PUT',
    body: JSON.stringify(data)
  }))
  
  return responseInterceptor(response)
}

// DELETE 请求
export const httpDelete = async <T>(url: string): Promise<T> => {
  const response = await fetch(`${BASE_URL}${url}`, requestInterceptor({
    method: 'DELETE'
  }))
  
  return responseInterceptor(response)
}

// 文件上传
export const httpUpload = async <T>(url: string, file: File): Promise<T> => {
  const formData = new FormData()
  formData.append('file', file)
  
  const response = await fetch(`${BASE_URL}${url}`, {
    method: 'POST',
    body: formData
    // 不设置 Content-Type，让浏览器自动设置
  })
  
  return responseInterceptor(response)
}

// 切换API模式
export const switchToBackendMode = (baseURL: string) => {
  // 可以通过环境变量或配置来切换
  console.log('切换到后端模式:', baseURL)
}
