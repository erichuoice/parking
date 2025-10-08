import axios from 'axios'
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { getToken, removeToken } from './auth'
import router from '@/router'

// 创建axios实例
const service: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
service.interceptors.request.use(
  (config) => {
    const token = getToken()
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    console.error('Request error:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  (response: AxiosResponse) => {
    const res = response.data
    const url = response.config.url || ''
    
    // 对于登录接口，直接返回响应数据，不检查code字段
    if (url.includes('/auth/admin-login')) {
      return res
    }
    
    // 对于后端返回success字段的接口，检查success而不是code
    if (res.hasOwnProperty('success')) {
      if (!res.success) {
        // 如果是401错误且不是刷新token请求，不显示错误消息（由拦截器处理）
        if (res.code === 401 && !url.includes('/auth/refresh')) {
          return Promise.reject(new Error(res.message || '未授权访问'))
        }
        // 其他错误显示消息
        if (res.code !== 401) {
          ElMessage.error(res.message || '请求失败')
        }
        return Promise.reject(new Error(res.message || '请求失败'))
      }
      return res
    }
    
    // 如果返回的状态码不是200，说明接口有问题
    if (res.code !== undefined && res.code !== 200) {
      // 401: 未授权
      if (res.code === 401) {
        // 如果不是刷新token请求，才调用handleUnauthorized
        if (!url.includes('/auth/refresh')) {
          handleUnauthorized()
        }
        return Promise.reject(new Error(res.message || '未授权访问'))
      }
      
      // 403: 权限不足
      if (res.code === 403) {
        ElMessage.error(res.message || '权限不足')
        return Promise.reject(new Error(res.message || '权限不足'))
      }
      
      // 其他错误
      ElMessage.error(res.message || '请求失败')
      return Promise.reject(new Error(res.message || '请求失败'))
    }
    
    return res
  },
  async (error) => {
    console.error('Response error:', error)
    
    if (error.response) {
      const { status, data } = error.response
      
      switch (status) {
        case 401:
          // 检查是否是刷新token的请求，如果是则直接处理未授权
          if (error.config.url?.includes('/auth/refresh')) {
            handleUnauthorized()
            break
          }
          
          // Token过期或无效，尝试刷新token
          const authStore = useAuthStore()
          const refreshSuccess = await authStore.refreshTokenAction()
          
          if (refreshSuccess) {
            // 刷新成功，重新发起原请求
            return service.request(error.config)
          } else {
            // 刷新失败，跳转到登录页
            handleUnauthorized()
          }
          break
          
        case 403:
          ElMessage.error(data?.message || '权限不足')
          break
          
        case 404:
          ElMessage.error('请求的资源不存在')
          break
          
        case 422:
          ElMessage.error(data?.message || '请求参数错误')
          break
          
        case 500:
          ElMessage.error('服务器内部错误')
          break
          
        default:
          ElMessage.error(data?.message || `请求失败 (${status})`)
      }
    } else if (error.code === 'ECONNABORTED') {
      ElMessage.error('请求超时，请检查网络连接')
    } else if (error.message === 'Network Error') {
      ElMessage.error('网络连接失败，请检查网络设置')
    } else {
      ElMessage.error(error.message || '请求失败')
    }
    
    return Promise.reject(error)
  }
)

// 处理未授权访问
const handleUnauthorized = () => {
  ElMessageBox.confirm(
    '登录状态已过期，请重新登录',
    '系统提示',
    {
      confirmButtonText: '重新登录',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    const authStore = useAuthStore()
    authStore.logout()
    router.push('/login')
  }).catch(() => {
    // 用户取消，清除token但不跳转
    removeToken()
  })
}

// 通用请求方法
export const request = {
  get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return service.get(url, config)
  },
  
  post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    return service.post(url, data, config)
  },
  
  put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    return service.put(url, data, config)
  },
  
  delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return service.delete(url, config)
  },
  
  patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    return service.patch(url, data, config)
  }
}

export default service