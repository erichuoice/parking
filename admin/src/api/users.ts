import { request } from '@/utils/request'
import type { ApiResponse, PaginationParams, PaginationResponse, User } from '@/types'

/**
 * 获取用户列表
 */
export const getUserList = (params: PaginationParams & {
  keyword?: string
  status?: string
  start_date?: string
  end_date?: string
}): Promise<ApiResponse<User[]> & { total: number; page: number; per_page: number }> => {
  return request.get('/admin/users', { params })
}

/**
 * 获取用户详情
 */
export const getUserDetail = (id: number): Promise<ApiResponse<User & {
  favorites: any[]
  purchases: any[]
  stats: {
    total_favorites: number
    total_purchases: number
    confirmed_purchases: number
    cancelled_purchases: number
  }
}>> => {
  return request.get(`/admin/users/${id}`)
}

/**
 * 更新用户状态
 */
export const updateUserStatus = (id: number, is_active: boolean): Promise<ApiResponse<null>> => {
  return request.patch(`/admin/users/${id}/status`, { is_active })
}

/**
 * 删除用户
 */
export const deleteUser = (id: number): Promise<ApiResponse<null>> => {
  return request.delete(`/admin/users/${id}`)
}

/**
 * 批量删除用户
 */
export const batchDeleteUsers = (ids: number[]): Promise<ApiResponse<null>> => {
  return request.delete('/admin/users/batch', { data: { ids } })
}

/**
 * 导出用户数据
 */
export const exportUsers = (params: {
  format: 'xlsx' | 'csv'
  keyword?: string
  status?: string
  start_date?: string
  end_date?: string
}): Promise<Blob> => {
  return request.get('/admin/users/export', {
    params,
    responseType: 'blob'
  })
}