import { request } from '@/utils/request'
import type { ApiResponse, PaginationParams, PaginationResponse, Parking } from '@/types'

/**
 * 获取车位列表
 */
export const getParkingList = (params: PaginationParams & {
  keyword?: string
  floor?: string
  status?: string
  min_price?: number
  max_price?: number
}): Promise<ApiResponse<PaginationResponse<Parking>>> => {
  return request.get('/admin/parking', { params })
}

/**
 * 获取车位详情
 */
export const getParkingDetail = (id: number): Promise<ApiResponse<Parking & {
  favorites_count: number
  purchases_count: number
  current_purchase?: any
}>> => {
  return request.get(`/admin/parking/${id}`)
}

/**
 * 创建车位
 */
export const createParking = (data: {
  number: string
  floor: string
  area: number
  price: number
  status: string
  description?: string
}): Promise<ApiResponse<Parking>> => {
  return request.post('/admin/parking', data)
}

/**
 * 更新车位
 */
export const updateParking = (id: number, data: {
  number?: string
  floor?: string
  area?: number
  price?: number
  status?: string
  description?: string
}): Promise<ApiResponse<Parking>> => {
  return request.put(`/admin/parking/${id}`, data)
}

/**
 * 删除车位
 */
export const deleteParking = (id: number): Promise<ApiResponse<null>> => {
  return request.delete(`/admin/parking/${id}`)
}

/**
 * 批量更新车位状态
 */
export const batchUpdateParkingStatus = (ids: number[], status: string): Promise<ApiResponse<null>> => {
  return request.patch('/admin/parking/batch/status', { ids, status })
}

/**
 * 批量更新车位价格
 */
export const batchUpdateParkingPrice = (ids: number[], price: number): Promise<ApiResponse<null>> => {
  return request.patch('/admin/parking/batch/price', { ids, price })
}

/**
 * 批量删除车位
 */
export const batchDeleteParking = (ids: number[]): Promise<ApiResponse<null>> => {
  return request.delete('/admin/parking/batch', { data: { ids } })
}

/**
 * 获取车位统计信息
 */
export const getParkingStats = (): Promise<ApiResponse<{
  total: number
  available: number
  reserved: number
  sold: number
  unavailable: number
  floor_stats: {
    floor: string
    total: number
    available: number
    reserved: number
    sold: number
    unavailable: number
  }[]
  price_stats: {
    min_price: number
    max_price: number
    avg_price: number
  }
}>> => {
  return request.get('/admin/parking/stats')
}

/**
 * 导出车位数据
 */
export const exportParking = (params: {
  format: 'xlsx' | 'csv'
  floor?: string
  status?: string
  min_price?: number
  max_price?: number
}): Promise<Blob> => {
  return request.get('/admin/parking/export', {
    params,
    responseType: 'blob'
  })
}

/**
 * 导入车位数据
 */
export const importParking = (file: File): Promise<ApiResponse<{
  success_count: number
  error_count: number
  errors: string[]
}>> => {
  const formData = new FormData()
  formData.append('file', file)
  
  return request.post('/admin/parking/import', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}