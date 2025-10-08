import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { login, refreshToken, getProfile } from '@/api/auth'
import { getToken, setToken, removeToken } from '@/utils/auth'
import type { LoginForm, AdminInfo } from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string>('')
  const userInfo = ref<AdminInfo | null>(null)
  const loading = ref(false)

  // 计算属性
  const isAuthenticated = computed(() => !!token.value)
  const hasPermission = computed(() => (permission: string) => {
    if (!userInfo.value) return false
    return userInfo.value.permissions?.includes(permission) || userInfo.value.role === 'super_admin'
  })

  // 初始化认证状态
  const initAuth = () => {
    const savedToken = getToken()
    if (savedToken) {
      token.value = savedToken
      // 获取用户信息
      fetchUserInfo()
    }
  }

  // 登录
  const loginAction = async (loginForm: LoginForm) => {
    try {
      loading.value = true
      const response = await login(loginForm)
      
      if (response.success) {
        token.value = response.token
        userInfo.value = response.admin
        setToken(response.token)
        
        ElMessage.success('登录成功')
        return true
      } else {
        ElMessage.error(response.message || '登录失败')
        return false
      }
    } catch (error: any) {
      console.error('Login error:', error)
      ElMessage.error(error.message || '登录失败，请检查网络连接')
      return false
    } finally {
      loading.value = false
    }
  }

  // 获取用户信息
  const fetchUserInfo = async () => {
    try {
      const response = await getProfile()
      if (response.code === 200) {
        userInfo.value = response.data
      } else {
        // Token可能已过期，尝试刷新
        await refreshTokenAction()
      }
    } catch (error) {
      console.error('Fetch user info error:', error)
      // 获取用户信息失败，可能token已过期
      logout()
    }
  }

  // 刷新Token
  const refreshTokenAction = async () => {
    try {
      const response = await refreshToken()
      if (response.success && response.code === 200) {
        token.value = response.data.access_token
        setToken(response.data.access_token)
        return true
      } else {
        // 刷新失败，清除认证状态
        logout()
        return false
      }
    } catch (error: any) {
      console.error('Refresh token error:', error)
      // 刷新token失败，清除认证状态
      logout()
      return false
    }
  }

  // 登出
  const logout = () => {
    token.value = ''
    userInfo.value = null
    removeToken()
    
    ElMessage.success('已退出登录')
  }

  // 更新用户信息
  const updateUserInfo = (info: Partial<AdminInfo>) => {
    if (userInfo.value) {
      userInfo.value = { ...userInfo.value, ...info }
    }
  }

  return {
    token,
    userInfo,
    loading,
    isAuthenticated,
    hasPermission,
    initAuth,
    login: loginAction,
    fetchUserInfo,
    refreshTokenAction,
    logout,
    updateUserInfo
  }
})