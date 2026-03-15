import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import 'element-plus/dist/index.css'

import App from './App.vue'
import router from './router'

// 抑制 ResizeObserver 警告
const debounce = (callback: () => void) => {
  let frame: number | null = null
  return () => {
    if (frame) cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => callback())
  }
}

const observer = new ResizeObserver(debounce(() => {
  // 什么都不做，只是抑制警告
}))

// 打印API配置信息
const USE_BACKEND = import.meta.env.VITE_USE_BACKEND === 'true'
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

console.log('%c[API配置]', 'color: #409EFF; font-weight: bold;')
console.log('%c模式:', 'color: #67C23A;', USE_BACKEND ? '后端模式' : '本地存储模式')
console.log('%c地址:', 'color: #67C23A;', API_BASE_URL)

const app = createApp(App)

// 创建Pinia实例并添加持久化插件
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)

app.use(pinia)
app.use(router)
app.use(ElementPlus, { locale: zhCn })

app.mount('#app')
