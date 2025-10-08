// 通用API响应格式
export interface ApiResponse<T = any> {
  code: number
  message: string
  data: T
}

// 分页参数
export interface PaginationParams {
  page: number
  per_page: number
}

// 分页响应
export interface PaginationResponse<T = any> {
  items: T[]
  total: number
  page: number
  per_page: number
  pages: number
  has_prev: boolean
  has_next: boolean
}

// 用户信息
export interface User {
  id: number
  openid: string
  nickname?: string
  avatar_url?: string
  phone?: string
  created_at: string
  updated_at: string
  last_login?: string
  is_active: boolean
}

// 车位信息
export interface Parking {
  id: number
  number: string
  floor: string
  area: number
  price: number
  status: 'available' | 'reserved' | 'sold' | 'unavailable'
  description?: string
  created_at: string
  updated_at: string
}

// 收藏记录
export interface Favorite {
  id: number
  user_id: number
  parking_id: number
  created_at: string
  user?: User
  parking?: Parking
}

// 认购记录
export interface Purchase {
  id: number
  user_id: number
  parking_id: number
  status: 'pending' | 'confirmed' | 'cancelled' | 'expired'
  purchase_time: string
  confirm_time?: string
  cancel_time?: string
  expire_time?: string
  notes?: string
  created_at: string
  updated_at: string
  user?: User
  parking?: Parking
}

// 管理员操作日志
export interface AdminLog {
  id: number
  admin_id: number
  action: string
  target_type?: string
  target_id?: number
  details?: string
  ip_address?: string
  user_agent?: string
  created_at: string
  admin?: {
    id: number
    username: string
  }
}

// 系统设置
export interface SystemSetting {
  id: number
  key: string
  value: string
  description?: string
  created_at: string
  updated_at: string
}

// 仪表板统计数据
export interface DashboardStats {
  totalUsers: number
  totalParkings: number
  availableParkings: number
  totalSales: number
  todayVisits: number
  userGrowth: number
  salesGrowth: number
  visitGrowth: number
}

// 筛选参数
export interface FilterParams {
  keyword?: string
  status?: string
  floor?: string
  start_date?: string
  end_date?: string
  [key: string]: any
}

// 排序参数
export interface SortParams {
  field: string
  order: 'asc' | 'desc'
}

// 表格列配置
export interface TableColumn {
  prop: string
  label: string
  width?: string | number
  minWidth?: string | number
  align?: 'left' | 'center' | 'right'
  sortable?: boolean
  formatter?: (row: any, column: any, cellValue: any) => string
  show?: boolean
}

// 表单规则
export interface FormRule {
  required?: boolean
  message?: string
  trigger?: string | string[]
  min?: number
  max?: number
  pattern?: RegExp
  validator?: (rule: any, value: any, callback: any) => void
}

// 选项
export interface Option {
  label: string
  value: string | number
  disabled?: boolean
}

// 文件上传
export interface UploadFile {
  name: string
  size: number
  type: string
  url?: string
  status?: 'ready' | 'uploading' | 'success' | 'error'
  percentage?: number
}

// WebSocket消息
export interface WebSocketMessage {
  type: string
  data: any
  timestamp: number
}

// 导出参数
export interface ExportParams {
  format: 'xlsx' | 'csv'
  filename?: string
  fields?: string[]
  filters?: FilterParams
}