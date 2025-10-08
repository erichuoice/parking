import { request } from '@/utils/request'
import type { ApiResponse } from '@/types'
import type { LoginForm, LoginResponse, RefreshTokenResponse, AdminInfo } from '@/types/auth'

/**
 * 管理员登录
 */
export const login = (data: LoginForm): Promise<LoginResponse> => {
  return request.post('/auth/admin-login', data)
}

/**
 * 刷新Token
 */
export const refreshToken = (): Promise<ApiResponse<RefreshTokenResponse>> => {
  return request.post('/auth/refresh')
}

/**
 * 获取当前管理员信息
 */
export const getProfile = (): Promise<ApiResponse<AdminInfo>> => {
  return request.get('/auth/profile')
}

/**
 * 验证Token
 */
export const verifyToken = (): Promise<ApiResponse<{ valid: boolean }>> => {
  return request.post('/auth/verify')
}

/**
 * 登出
 */
export const logout = (): Promise<ApiResponse<null>> => {
  return request.post('/auth/logout')
}