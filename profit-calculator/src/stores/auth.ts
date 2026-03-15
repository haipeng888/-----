import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

// 默认管理员账号
const DEFAULT_USERNAME = 'admin'
const DEFAULT_PASSWORD = 'admin'

export interface UserInfo {
  username: string
  role: string
}

export const useAuthStore = defineStore('auth', () => {
  // State
  const token = ref<string | null>(localStorage.getItem('auth_token'))
  const userInfo = ref<UserInfo | null>(JSON.parse(localStorage.getItem('user_info') || 'null'))

  // Getters
  const isLoggedIn = computed(() => !!token.value)
  const username = computed(() => userInfo.value?.username || '')

  // Actions
  const login = async (username: string, password: string): Promise<boolean> => {
    // 简单的本地验证
    if (username === DEFAULT_USERNAME && password === DEFAULT_PASSWORD) {
      const mockToken = 'mock_token_' + Date.now()
      const user: UserInfo = {
        username: username,
        role: 'admin'
      }

      token.value = mockToken
      userInfo.value = user

      localStorage.setItem('auth_token', mockToken)
      localStorage.setItem('user_info', JSON.stringify(user))

      return true
    }
    return false
  }

  const logout = () => {
    token.value = null
    userInfo.value = null
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_info')
  }

  const checkAuth = (): boolean => {
    const storedToken = localStorage.getItem('auth_token')
    const storedUser = localStorage.getItem('user_info')

    if (storedToken && storedUser) {
      token.value = storedToken
      userInfo.value = JSON.parse(storedUser)
      return true
    }
    return false
  }

  return {
    token,
    userInfo,
    isLoggedIn,
    username,
    login,
    logout,
    checkAuth
  }
}, {
  persist: true
})
