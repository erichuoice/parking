import { request } from '@/utils/request'
import type { ApiResponse, DashboardStats } from '@/types'

/**
 * 获取仪表板统计数据
 */
export const getDashboardStats = () => {
  return request.get('/admin/dashboard')
}

/**
 * 获取用户增长趋势
 */
export const getUserGrowthTrend = (params: { period?: string } = {}) => {
  const { period = '30d' } = params
  return request.get(`/dashboard/user-growth?period=${period}`)
}

/**
 * 获取销售趋势
 */
export const getSalesTrend = (params: { period?: string } = {}) => {
  const { period = '30d' } = params
  return request.get(`/dashboard/sales-trend?period=${period}`)
}

/**
 * 获取车位状态分布
 */
export const getParkingStatusDistribution = (): Promise<ApiResponse<{
  labels: string[]
  data: number[]
  colors: string[]
}>> => {
  return request.get('/dashboard/parking-distribution')
}

/**
 * 获取楼层销售情况
 */
export const getFloorSalesStats = (): Promise<ApiResponse<{
  floors: {
    floor: string
    total: number
    sold: number
    reserved: number
    available: number
    sales_rate: number
    revenue: number
  }[]
}>> => {
  return request.get('/dashboard/floor-sales')
}

/**
 * 获取热门车位
 */
export const getPopularParking = (params: { limit?: number } = {}) => {
  const { limit = 5 } = params
  return request.get(`/dashboard/hot-parkings?limit=${limit}`)
}

/**
 * 获取最近活动
 */
export const getRecentActivities = (params: { limit?: number } = {}) => {
  const { limit = 10 } = params
  return request.get(`/dashboard/recent-activities?limit=${limit}`)
}

/**
 * 获取实时统计
 */
export const getRealTimeStats = (): Promise<ApiResponse<{
  online_users: number
  today_new_users: number
  today_purchases: number
  today_revenue: number
  pending_purchases: number
  system_status: {
    database: 'healthy' | 'warning' | 'error'
    websocket: 'healthy' | 'warning' | 'error'
    cache: 'healthy' | 'warning' | 'error'
  }
}>> => {
  return request.get('/admin/dashboard/realtime')
}

/**
 * 获取楼层销售情况
 */
export const getFloorSales = (): Promise<ApiResponse<{
  floors: {
    floor: string
    total: number
    sold: number
    reserved: number
    available: number
    sales_rate: number
    revenue: number
  }[]
}>> => {
  return request.get('/dashboard/floor-sales')
}

/**
 * 获取热门车位 (别名)
 */
export const getHotParkings = (params: { limit?: number } = {}) => {
  return getPopularParking(params)
}