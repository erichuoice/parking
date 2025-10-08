import Cookies from 'js-cookie'

const TOKEN_KEY = 'admin_token'
const TOKEN_EXPIRES = 7 // 7天

/**
 * 获取Token
 */
export const getToken = (): string | undefined => {
  return Cookies.get(TOKEN_KEY)
}

/**
 * 设置Token
 */
export const setToken = (token: string): void => {
  Cookies.set(TOKEN_KEY, token, { expires: TOKEN_EXPIRES })
}

/**
 * 移除Token
 */
export const removeToken = (): void => {
  Cookies.remove(TOKEN_KEY)
}

/**
 * 检查Token是否存在
 */
export const hasToken = (): boolean => {
  return !!getToken()
}

/**
 * 解析JWT Token
 */
export const parseToken = (token: string) => {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(jsonPayload)
  } catch (error) {
    console.error('Parse token error:', error)
    return null
  }
}

/**
 * 检查Token是否过期
 */
export const isTokenExpired = (token?: string): boolean => {
  if (!token) {
    token = getToken()
  }
  
  if (!token) {
    return true
  }
  
  const payload = parseToken(token)
  if (!payload || !payload.exp) {
    return true
  }
  
  // JWT的exp是秒级时间戳，需要转换为毫秒
  const expTime = payload.exp * 1000
  const currentTime = Date.now()
  
  // 提前5分钟判断为过期，给刷新token留出时间
  return expTime - currentTime < 5 * 60 * 1000
}

/**
 * 获取Token中的用户信息
 */
export const getTokenUserInfo = (token?: string) => {
  if (!token) {
    token = getToken()
  }
  
  if (!token) {
    return null
  }
  
  const payload = parseToken(token)
  return payload ? {
    id: payload.sub,
    username: payload.username,
    role: payload.role,
    exp: payload.exp,
    iat: payload.iat
  } : null
}