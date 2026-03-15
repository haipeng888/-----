// HTTP 请求工具 - 支持前后端分离模式
// 当前版本：真实 HTTP 请求实现

// 基础配置
interface HttpConfig {
  baseURL: string
  timeout: number
  headers: Record<string, string>
}

// 当前配置
const config: HttpConfig = {
  baseURL: '/api', // 使用相对路径，通过代理转发到后端
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
}

// 请求拦截器
const requestInterceptors: Array<(config: any) => any> = []

// 响应拦截器
const responseInterceptors: Array<(response: any) => any> = []

// 添加请求拦截器
export const addRequestInterceptor = (fn: (config: any) => any) => {
  requestInterceptors.push(fn)
}

// 添加响应拦截器
export const addResponseInterceptor = (fn: (response: any) => any) => {
  responseInterceptors.push(fn)
}

// 构建完整URL
const buildURL = (url: string): string => {
  if (url.startsWith('http')) {
    return url
  }
  const baseURL = config.baseURL.replace(/\/$/, '')
  const path = url.startsWith('/') ? url : `/${url}`
  return baseURL + path
}

// 处理响应
const handleResponse = async (response: Response): Promise<any> => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({
      code: response.status,
      message: response.statusText || '请求失败'
    }))
    throw new Error(error.message || `HTTP ${response.status}: ${response.statusText}`)
  }
  return response.json()
}

// GET 请求
export const httpGet = async <T>(url: string, params?: Record<string, any>): Promise<T> => {
  const queryString = params 
    ? '?' + new URLSearchParams(params as Record<string, string>).toString() 
    : ''
  
  const fullURL = buildURL(url) + queryString
  
  const fetchConfig: RequestInit = {
    method: 'GET',
    headers: config.headers,
    credentials: 'include'
  }
  
  // 应用请求拦截器
  let finalConfig = fetchConfig
  for (const interceptor of requestInterceptors) {
    finalConfig = interceptor(finalConfig) || finalConfig
  }
  
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), config.timeout)
  
  try {
    const response = await fetch(fullURL, {
      ...finalConfig,
      signal: controller.signal
    })
    clearTimeout(timeoutId)
    
    const data = await handleResponse(response)
    
    // 应用响应拦截器
    let finalData = data
    for (const interceptor of responseInterceptors) {
      finalData = interceptor(finalData) || finalData
    }
    
    return finalData
  } catch (error: any) {
    clearTimeout(timeoutId)
    if (error.name === 'AbortError') {
      throw new Error('请求超时，请稍后重试')
    }
    throw error
  }
}

// POST 请求
export const httpPost = async <T>(url: string, data?: any): Promise<T> => {
  const fullURL = buildURL(url)
  
  const fetchConfig: RequestInit = {
    method: 'POST',
    headers: config.headers,
    credentials: 'include',
    body: data ? JSON.stringify(data) : undefined
  }
  
  // 应用请求拦截器
  let finalConfig = fetchConfig
  for (const interceptor of requestInterceptors) {
    finalConfig = interceptor(finalConfig) || finalConfig
  }
  
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), config.timeout)
  
  try {
    const response = await fetch(fullURL, {
      ...finalConfig,
      signal: controller.signal
    })
    clearTimeout(timeoutId)
    
    const result = await handleResponse(response)
    
    // 应用响应拦截器
    let finalData = result
    for (const interceptor of responseInterceptors) {
      finalData = interceptor(finalData) || finalData
    }
    
    return finalData
  } catch (error: any) {
    clearTimeout(timeoutId)
    if (error.name === 'AbortError') {
      throw new Error('请求超时，请稍后重试')
    }
    throw error
  }
}

// PUT 请求
export const httpPut = async <T>(url: string, data?: any): Promise<T> => {
  const fullURL = buildURL(url)
  
  const fetchConfig: RequestInit = {
    method: 'PUT',
    headers: config.headers,
    credentials: 'include',
    body: data ? JSON.stringify(data) : undefined
  }
  
  let finalConfig = fetchConfig
  for (const interceptor of requestInterceptors) {
    finalConfig = interceptor(finalConfig) || finalConfig
  }
  
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), config.timeout)
  
  try {
    const response = await fetch(fullURL, {
      ...finalConfig,
      signal: controller.signal
    })
    clearTimeout(timeoutId)
    
    const result = await handleResponse(response)
    
    let finalData = result
    for (const interceptor of responseInterceptors) {
      finalData = interceptor(finalData) || finalData
    }
    
    return finalData
  } catch (error: any) {
    clearTimeout(timeoutId)
    if (error.name === 'AbortError') {
      throw new Error('请求超时，请稍后重试')
    }
    throw error
  }
}

// DELETE 请求
export const httpDelete = async <T>(url: string): Promise<T> => {
  const fullURL = buildURL(url)
  
  const fetchConfig: RequestInit = {
    method: 'DELETE',
    headers: config.headers,
    credentials: 'include'
  }
  
  let finalConfig = fetchConfig
  for (const interceptor of requestInterceptors) {
    finalConfig = interceptor(finalConfig) || finalConfig
  }
  
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), config.timeout)
  
  try {
    const response = await fetch(fullURL, {
      ...finalConfig,
      signal: controller.signal
    })
    clearTimeout(timeoutId)
    
    const result = await handleResponse(response)
    
    let finalData = result
    for (const interceptor of responseInterceptors) {
      finalData = interceptor(finalData) || finalData
    }
    
    return finalData
  } catch (error: any) {
    clearTimeout(timeoutId)
    if (error.name === 'AbortError') {
      throw new Error('请求超时，请稍后重试')
    }
    throw error
  }
}

// 文件上传
export const httpUpload = async <T>(url: string, file: File, onProgress?: (progress: number) => void): Promise<T> => {
  const fullURL = buildURL(url)
  
  const formData = new FormData()
  formData.append('file', file)
  
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', fullURL)
    
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress((e.loaded / e.total) * 100)
      }
    }
    
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.response))
        } catch {
          resolve(xhr.response as T)
        }
      } else {
        try {
          const error = JSON.parse(xhr.response)
          reject(new Error(error.message || '上传失败'))
        } catch {
          reject(new Error(`上传失败: ${xhr.statusText}`))
        }
      }
    }
    
    xhr.onerror = () => reject(new Error('上传失败'))
    xhr.send(formData)
  })
}

// 导出配置（供后续使用）
export { config as httpConfig }

// 切换为后端模式的方法
export const switchToBackendMode = (baseURL: string) => {
  config.baseURL = baseURL
  console.log(`[HTTP] Switched to backend mode: ${baseURL}`)
}
