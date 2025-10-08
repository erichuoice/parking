import { request } from '@/utils/request'
import type { ApiResponse, SystemSetting, AdminLog, PaginationParams, PaginationResponse } from '@/types'

/**
 * 获取系统设置
 */
export const getSystemSettings = (): Promise<ApiResponse<SystemSetting[]>> => {
  return request.get('/admin/settings')
}

/**
 * 更新系统设置
 */
export const updateSystemSettings = (settings: {
  key: string
  value: string
}[]): Promise<ApiResponse<null>> => {
  return request.put('/admin/settings', { settings })
}

/**
 * 获取单个系统设置
 */
export const getSystemSetting = (key: string): Promise<ApiResponse<SystemSetting>> => {
  return request.get(`/admin/settings/${key}`)
}

/**
 * 更新单个系统设置
 */
export const updateSystemSetting = (key: string, value: string): Promise<ApiResponse<null>> => {
  return request.put(`/admin/settings/${key}`, { value })
}

/**
 * 获取管理员操作日志
 */
export const getAdminLogs = (params: PaginationParams & {
  admin_id?: number
  action?: string
  target_type?: string
  start_date?: string
  end_date?: string
}): Promise<ApiResponse<PaginationResponse<AdminLog>>> => {
  return request.get('/admin/logs', { params })
}

/**
 * 清理操作日志
 */
export const clearAdminLogs = (params: {
  before_date?: string
  admin_id?: number
}): Promise<ApiResponse<{ deleted_count: number }>> => {
  return request.delete('/admin/logs', { data: params })
}

/**
 * 导出操作日志
 */
export const exportAdminLogs = (params: {
  format: 'xlsx' | 'csv'
  admin_id?: number
  action?: string
  start_date?: string
  end_date?: string
}): Promise<Blob> => {
  return request.get('/admin/logs/export', {
    params,
    responseType: 'blob'
  })
}

/**
 * 获取系统信息
 */
export const getSystemInfo = (): Promise<ApiResponse<{
  version: string
  python_version: string
  database: {
    type: string
    version: string
    size: string
  }
  server: {
    os: string
    cpu_count: number
    memory_total: string
    memory_used: string
    disk_total: string
    disk_used: string
  }
  uptime: string
  last_backup?: string
}>> => {
  return request.get('/admin/system/info')
}

/**
 * 备份数据库
 */
export const backupDatabase = (): Promise<ApiResponse<{
  backup_file: string
  backup_size: string
  backup_time: string
}>> => {
  return request.post('/admin/system/backup')
}

/**
 * 获取备份列表
 */
export const getBackupList = (): Promise<ApiResponse<{
  filename: string
  size: string
  created_at: string
}[]>> => {
  return request.get('/admin/system/backups')
}

/**
 * 下载备份文件
 */
export const downloadBackup = (filename: string): Promise<Blob> => {
  return request.get(`/admin/system/backups/${filename}/download`, {
    responseType: 'blob'
  })
}

/**
 * 删除备份文件
 */
export const deleteBackup = (filename: string): Promise<ApiResponse<null>> => {
  return request.delete(`/admin/system/backups/${filename}`)
}

/**
 * 清理缓存
 */
export const clearCache = (): Promise<ApiResponse<null>> => {
  return request.post('/admin/system/clear-cache')
}

/**
 * 重启系统
 */
export const restartSystem = (): Promise<ApiResponse<null>> => {
  return request.post('/admin/system/restart')
}

/**
 * 获取备份列表 (别名)
 */
export const getBackups = getBackupList