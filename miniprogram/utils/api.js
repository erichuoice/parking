// utils/api.js

// 兼容Node.js环境的getApp函数和wx对象
let app
let wx

// 检查是否在微信小程序环境中
const isWeChatMiniProgram = typeof getApp !== 'undefined' && typeof wx !== 'undefined'

if (isWeChatMiniProgram) {
  try {
    app = getApp()
    wx = wx
  } catch (e) {
    console.warn('获取微信小程序环境失败:', e)
    app = null
    wx = null
  }
} else {
  // Node.js环境下的模拟
  app = {
    globalData: {
      appConfig: {
        apiBaseUrl: 'https://api.hengzhao-parking.com',
        wsUrl: 'wss://ws.hengzhao-parking.com'
      },
      token: null
    }
  }
  // 模拟wx对象
  wx = {
    showLoading: () => {},
    hideLoading: () => {},
    showToast: () => {},
    request: (options) => {
      if (options.fail) options.fail({ errMsg: 'request:fail (模拟环境)' })
    },
    reLaunch: () => {},
    uploadFile: (options) => {
      if (options.fail) options.fail({ errMsg: 'uploadFile:fail (模拟环境)' })
    },
    connectSocket: () => ({
      onOpen: () => {},
      onMessage: () => {},
      onError: () => {},
      onClose: () => {},
      send: () => {},
      close: () => {}
    })
  }
}

/**
 * HTTP请求封装
 */
class HttpRequest {
  constructor() {
    this.timeout = 10000
  }

  getBaseURL() {
    // 在开发环境中使用本地服务器
    if (app && app.globalData && app.globalData.appConfig && app.globalData.appConfig.debug) {
      return app.globalData.appConfig.apiBaseUrl || 'http://127.0.0.1:5001'
    }
    return app.globalData.appConfig.apiBaseUrl || 'https://api.hengzhao-parking.com'
  }

  /**
   * 发起请求
   * @param {Object} options 请求配置
   * @returns {Promise} Promise对象
   */
  request(options) {
    return new Promise((resolve, reject) => {
      const {
        url,
        method = 'GET',
        data = {},
        header = {},
        showLoading = true,
        loadingText = '加载中...',
        showError = true
      } = options

      // 显示加载提示
      if (showLoading) {
        wx.showLoading({
          title: loadingText,
          mask: true
        })
      }

      // 构建请求头
      const requestHeader = {
        'Content-Type': 'application/json',
        ...header
      }

      // 添加认证token
      if (app.globalData.token) {
        requestHeader['Authorization'] = `Bearer ${app.globalData.token}`
      }

      wx.request({
        url: this.getBaseURL() + url,
        method: method,
        data: data,
        header: requestHeader,
        timeout: this.timeout,
        success: (res) => {
          if (showLoading) {
            wx.hideLoading()
          }

          const { statusCode, data: responseData } = res

          if (statusCode === 200) {
            if (responseData.code === 0) {
              resolve(responseData)
            } else {
              // 业务错误
              if (showError) {
                wx.showToast({
                  title: responseData.message || '请求失败',
                  icon: 'none'
                })
              }
              reject(responseData)
            }
          } else if (statusCode === 401) {
            // 未授权，清除登录状态
            app.logout()
            wx.showToast({
              title: '登录已过期，请重新登录',
              icon: 'none'
            })
            setTimeout(() => {
              wx.reLaunch({
                url: '/pages/login/login'
              })
            }, 1500)
            reject(res)
          } else {
            // HTTP错误
            if (showError) {
              wx.showToast({
                title: `请求失败(${statusCode})`,
                icon: 'none'
              })
            }
            reject(res)
          }
        },
        fail: (err) => {
          if (showLoading) {
            wx.hideLoading()
          }

          console.error('请求失败:', err)
          
          if (showError) {
            let errorMsg = '网络异常，请检查网络连接'
            if (err.errMsg) {
              if (err.errMsg.includes('timeout')) {
                errorMsg = '请求超时，请重试'
              } else if (err.errMsg.includes('fail')) {
                errorMsg = '网络连接失败'
              }
            }
            
            wx.showToast({
              title: errorMsg,
              icon: 'none'
            })
          }
          
          reject(err)
        }
      })
    })
  }

  /**
   * GET请求
   */
  get(url, data = {}, options = {}) {
    return this.request({
      url,
      method: 'GET',
      data,
      ...options
    })
  }

  /**
   * POST请求
   */
  post(url, data = {}, options = {}) {
    return this.request({
      url,
      method: 'POST',
      data,
      ...options
    })
  }

  /**
   * PUT请求
   */
  put(url, data = {}, options = {}) {
    return this.request({
      url,
      method: 'PUT',
      data,
      ...options
    })
  }

  /**
   * DELETE请求
   */
  delete(url, data = {}, options = {}) {
    return this.request({
      url,
      method: 'DELETE',
      data,
      ...options
    })
  }
}

// 创建请求实例
const http = new HttpRequest()

/**
 * API接口定义
 */
const API = {
  // 用户相关
  user: {
    // 微信登录
    wxLogin: (data) => http.post('/api/auth/wx-login', data),
    // 获取用户信息
    getProfile: () => http.get('/api/user/profile'),
    // 更新用户信息
    updateProfile: (data) => http.put('/api/user/profile', data),
    // 获取购买记录
    getPurchases: (params) => http.get('/api/user/purchases', params),
    // 获取收藏记录
    getFavorites: (params) => http.get('/api/user/favorites', params)
  },

  // 车位相关
  parking: {
    // 获取车位列表
    getList: (params) => http.get('/api/parkings', params),
    // 获取车位详情
    getDetail: (id) => http.get(`/api/parkings/${id}`),
    // 获取楼层车位
    getByFloor: (floor, params) => http.get(`/api/parkings/floor/${floor}`, params),
    // 搜索车位
    search: (params) => http.get('/api/parkings/search', params)
  },

  // 收藏相关
  favorite: {
    // 添加收藏
    add: (parkingId) => http.post('/api/favorites', { parking_id: parkingId }),
    // 取消收藏
    remove: (parkingId) => http.delete('/api/favorites', { parking_id: parkingId }),
    // 检查收藏状态
    check: (parkingId) => http.get(`/api/favorites/check/${parkingId}`)
  },

  // 认购相关
  purchase: {
    // 提交认购
    submit: (data) => http.post('/api/purchases', data),
    // 取消认购
    cancel: (id) => http.delete(`/api/purchases/${id}`),
    // 获取认购详情
    getDetail: (id) => http.get(`/api/purchases/${id}`)
  },

  // 系统相关
  system: {
    // 获取系统设置
    getSettings: () => http.get('/api/system/settings'),
    // 获取服务器时间
    getTime: () => http.get('/api/system/time'),
    // 获取统计数据
    getStats: () => http.get('/api/system/stats'),
    // 获取公告列表
    getNotices: (params) => http.get('/api/system/notices', params)
  },

  // 文件上传
  upload: {
    // 上传图片
    image: (filePath) => {
      return new Promise((resolve, reject) => {
        wx.showLoading({
          title: '上传中...',
          mask: true
        })

        wx.uploadFile({
          url: http.baseURL + '/api/upload/image',
          filePath: filePath,
          name: 'file',
          header: {
            'Authorization': `Bearer ${app.globalData.token}`
          },
          success: (res) => {
            wx.hideLoading()
            
            try {
              const data = JSON.parse(res.data)
              if (data.code === 0) {
                resolve(data)
              } else {
                wx.showToast({
                  title: data.message || '上传失败',
                  icon: 'none'
                })
                reject(data)
              }
            } catch (err) {
              wx.showToast({
                title: '上传失败',
                icon: 'none'
              })
              reject(err)
            }
          },
          fail: (err) => {
            wx.hideLoading()
            wx.showToast({
              title: '上传失败',
              icon: 'none'
            })
            reject(err)
          }
        })
      })
    }
  }
}

/**
 * WebSocket管理类
 */
class WebSocketManager {
  constructor() {
    this.socket = null
    this.isConnected = false
    this.reconnectTimer = null
    this.reconnectCount = 0
    this.maxReconnectCount = 5
    this.reconnectInterval = 3000
    this.heartbeatTimer = null
    this.heartbeatInterval = 30000
    this.listeners = new Map()
  }

  /**
   * 获取单例实例
   */
  static getInstance() {
    if (!WebSocketManager.instance) {
      WebSocketManager.instance = new WebSocketManager()
    }
    return WebSocketManager.instance
  }

  /**
   * 连接WebSocket
   */
  connect() {
    if (this.socket && this.isConnected) {
      return
    }

    const wsUrl = app.globalData.wsUrl
    if (!wsUrl) {
      console.error('WebSocket URL未配置')
      return
    }

    console.log('连接WebSocket:', wsUrl)

    this.socket = wx.connectSocket({
      url: wsUrl,
      protocols: ['websocket']
    })

    this.socket.onOpen(() => {
      console.log('WebSocket连接成功')
      this.isConnected = true
      this.reconnectCount = 0
      
      // 发送认证信息
      if (app.globalData.token) {
        this.send({
          type: 'auth',
          token: app.globalData.token
        })
      }
      
      // 开始心跳
      this.startHeartbeat()
      
      // 触发连接成功事件
      this.emit('connect')
    })

    this.socket.onMessage((res) => {
      try {
        const data = JSON.parse(res.data)
        console.log('收到WebSocket消息:', data)
        
        // 处理不同类型的消息
        switch (data.type) {
          case 'heartbeat':
            // 心跳响应
            break
          case 'parking_update':
            // 车位状态更新
            this.emit('parkingUpdate', data.data)
            break
          case 'purchase_update':
            // 认购状态更新
            this.emit('purchaseUpdate', data.data)
            break
          case 'countdown_sync':
            // 倒计时同步
            this.emit('countdownSync', data.data)
            break
          case 'system_notice':
            // 系统通知
            this.emit('systemNotice', data.data)
            break
          default:
            this.emit('message', data)
        }
      } catch (err) {
        console.error('解析WebSocket消息失败:', err)
      }
    })

    this.socket.onError((err) => {
      console.error('WebSocket连接错误:', err)
      this.isConnected = false
      this.emit('error', err)
    })

    this.socket.onClose(() => {
      console.log('WebSocket连接关闭')
      this.isConnected = false
      this.stopHeartbeat()
      this.emit('close')
      
      // 自动重连
      this.reconnect()
    })
  }

  /**
   * 断开连接
   */
  disconnect() {
    if (this.socket) {
      this.socket.close()
      this.socket = null
    }
    this.isConnected = false
    this.stopHeartbeat()
    this.stopReconnect()
  }

  /**
   * 发送消息
   */
  send(data) {
    if (this.socket && this.isConnected) {
      this.socket.send({
        data: JSON.stringify(data)
      })
    } else {
      console.warn('WebSocket未连接，无法发送消息')
    }
  }

  /**
   * 重连
   */
  reconnect() {
    if (this.reconnectCount >= this.maxReconnectCount) {
      console.log('WebSocket重连次数已达上限')
      return
    }

    this.reconnectCount++
    console.log(`WebSocket重连中... (${this.reconnectCount}/${this.maxReconnectCount})`)

    this.reconnectTimer = setTimeout(() => {
      this.connect()
    }, this.reconnectInterval)
  }

  /**
   * 停止重连
   */
  stopReconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  /**
   * 开始心跳
   */
  startHeartbeat() {
    this.heartbeatTimer = setInterval(() => {
      this.send({ type: 'heartbeat' })
    }, this.heartbeatInterval)
  }

  /**
   * 停止心跳
   */
  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  /**
   * 监听事件
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, [])
    }
    this.listeners.get(event).push(callback)
  }

  /**
   * 移除事件监听
   */
  off(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event)
      const index = callbacks.indexOf(callback)
      if (index > -1) {
        callbacks.splice(index, 1)
      }
    }
  }

  /**
   * 触发事件
   */
  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data)
        } catch (err) {
          console.error('WebSocket事件回调执行失败:', err)
        }
      })
    }
  }
}

module.exports = {
  http,
  API,
  WebSocketManager
}