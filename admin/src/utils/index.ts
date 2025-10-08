import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import relativeTime from 'dayjs/plugin/relativeTime'
import duration from 'dayjs/plugin/duration'

// 配置dayjs
dayjs.locale('zh-cn')
dayjs.extend(relativeTime)
dayjs.extend(duration)

/**
 * 格式化日期时间
 */
export const formatDateTime = (date: string | Date | number, format = 'YYYY-MM-DD HH:mm:ss'): string => {
  return dayjs(date).format(format)
}

/**
 * 格式化日期
 */
export const formatDate = (date: string | Date | number): string => {
  return dayjs(date).format('YYYY-MM-DD')
}

/**
 * 格式化时间
 */
export const formatTime = (date: string | Date | number): string => {
  return dayjs(date).format('HH:mm:ss')
}

/**
 * 相对时间
 */
export const fromNow = (date: string | Date | number): string => {
  return dayjs(date).fromNow()
}

/**
 * 格式化文件大小
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * 格式化数字
 */
export const formatNumber = (num: number, precision = 2): string => {
  return num.toLocaleString('zh-CN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: precision
  })
}

/**
 * 格式化金额
 */
export const formatMoney = (amount: number, currency = '¥'): string => {
  return currency + formatNumber(amount, 2)
}

/**
 * 格式化货币 (formatMoney 的别名)
 */
export const formatCurrency = formatMoney

/**
 * 防抖函数
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number,
  immediate = false
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | null = null
  
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null
      if (!immediate) func(...args)
    }
    
    const callNow = immediate && !timeout
    
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(later, wait)
    
    if (callNow) func(...args)
  }
}

/**
 * 节流函数
 */
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean
  
  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

/**
 * 深拷贝
 */
export const deepClone = <T>(obj: T): T => {
  if (obj === null || typeof obj !== 'object') {
    return obj
  }
  
  if (obj instanceof Date) {
    return new Date(obj.getTime()) as unknown as T
  }
  
  if (obj instanceof Array) {
    return obj.map(item => deepClone(item)) as unknown as T
  }
  
  if (typeof obj === 'object') {
    const clonedObj = {} as { [key: string]: any }
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key])
      }
    }
    return clonedObj as T
  }
  
  return obj
}

/**
 * 生成随机字符串
 */
export const randomString = (length = 8): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * 获取车位状态文本
 */
export const getParkingStatusText = (status: string): string => {
  const statusMap: Record<string, string> = {
    'available': '可售',
    'reserved': '已预订',
    'sold': '已售出',
    'unavailable': '不可售'
  }
  return statusMap[status] || status
}

/**
 * 获取车位状态颜色
 */
export const getParkingStatusColor = (status: string): string => {
  const colorMap: Record<string, string> = {
    'available': '#67C23A',
    'reserved': '#E6A23C',
    'sold': '#F56C6C',
    'unavailable': '#909399'
  }
  return colorMap[status] || '#909399'
}

/**
 * 获取楼层显示名称
 */
export const getFloorDisplayName = (floor: string): string => {
  const floorMap: Record<string, string> = {
    'B1': '地下一层',
    'B2': '地下二层',
    'B3': '地下三层'
  }
  return floorMap[floor] || floor
}

/**
 * 获取楼层名称 (getFloorDisplayName 的别名)
 */
export const getFloorName = getFloorDisplayName

/**
 * 验证手机号
 */
export const validatePhone = (phone: string): boolean => {
  const phoneRegex = /^1[3-9]\d{9}$/
  return phoneRegex.test(phone)
}

/**
 * 验证邮箱
 */
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * 下载文件
 */
export const downloadFile = (url: string, filename?: string): void => {
  const link = document.createElement('a')
  link.href = url
  if (filename) {
    link.download = filename
  }
  link.target = '_blank'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * 复制到剪贴板
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (error) {
    console.error('Copy to clipboard failed:', error)
    return false
  }
}

/**
 * 获取URL参数
 */
export const getUrlParams = (url?: string): Record<string, string> => {
  const params: Record<string, string> = {}
  const searchParams = new URLSearchParams(url ? new URL(url).search : window.location.search)
  
  for (const [key, value] of searchParams) {
    params[key] = value
  }
  
  return params
}

/**
 * 设置URL参数
 */
export const setUrlParams = (params: Record<string, string | number>): void => {
  const url = new URL(window.location.href)
  
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value))
    } else {
      url.searchParams.delete(key)
    }
  })
  
  window.history.replaceState({}, '', url.toString())
}