// 登录表单
export interface LoginForm {
  username: string
  password: string
  remember?: boolean
}

// 管理员信息
export interface AdminInfo {
  id: number
  username: string
  email?: string
  role: 'admin' | 'super_admin'
  permissions?: string[]
  last_login?: string
  created_at: string
  updated_at: string
  is_active: boolean
}

// 登录响应
export interface LoginResponse {
  success: boolean
  message: string
  token: string
  admin: AdminInfo
  expires_in: number
}

// Token刷新响应
export interface RefreshTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
}