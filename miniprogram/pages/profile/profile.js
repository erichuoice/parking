// pages/profile/profile.js
const app = getApp()
const { API } = require('../../utils/api')
const { formatTime, copyToClipboard, makePhoneCall } = require('../../utils/util')

Page({
  data: {
    userInfo: null,
    stats: {
      favoriteCount: 0,
      purchaseCount: 0,
      confirmedCount: 0
    },
    systemInfo: {
      version: '1.0.0',
      updateTime: '2024-01-01'
    },
    showUserInfo: false,
    wsConnected: false
  },

  onLoad(options) {
    console.log('Profile page loaded with options:', options)
  },

  onShow() {
    console.log('Profile page shown')
    this.loadUserInfo()
    this.loadUserStats()
    this.loadSystemInfo()
    this.setupWebSocket()
  },

  onHide() {
    console.log('Profile page hidden')
    this.cleanupWebSocket()
  },

  onUnload() {
    console.log('Profile page unloaded')
    this.cleanupWebSocket()
  },

  // 加载用户信息
  loadUserInfo() {
    const userInfo = app.globalData.userInfo
    if (userInfo) {
      this.setData({ userInfo })
    }
  },

  // 加载用户统计数据
  async loadUserStats() {
    if (!app.globalData.token) return

    try {
      const response = await API.user.getStats()
      
      if (response.success) {
        this.setData({
          stats: response.data
        })
      }
    } catch (error) {
      console.error('Load user stats error:', error)
    }
  },

  // 加载系统信息
  async loadSystemInfo() {
    try {
      const response = await API.system.getInfo()
      
      if (response.success) {
        this.setData({
          systemInfo: response.data
        })
      }
    } catch (error) {
      console.error('Load system info error:', error)
    }
  },

  // 设置WebSocket
  setupWebSocket() {
    if (app.wsManager) {
      // 监听WebSocket连接状态
      wx.$on('wsConnected', this.onWebSocketConnected)
      wx.$on('wsDisconnected', this.onWebSocketDisconnected)
      
      // 更新连接状态
      this.setData({
        wsConnected: app.wsManager.isConnected()
      })
    }
  },

  // 清理WebSocket
  cleanupWebSocket() {
    wx.$off('wsConnected', this.onWebSocketConnected)
    wx.$off('wsDisconnected', this.onWebSocketDisconnected)
  },

  // WebSocket连接成功
  onWebSocketConnected() {
    this.setData({ wsConnected: true })
  },

  // WebSocket连接断开
  onWebSocketDisconnected() {
    this.setData({ wsConnected: false })
  },

  // 显示用户信息详情
  onShowUserInfo() {
    this.setData({ showUserInfo: true })
  },

  // 关闭用户信息详情
  onCloseUserInfo() {
    this.setData({ showUserInfo: false })
  },

  // 我的收藏
  onMyFavorites() {
    if (!this.checkLogin()) return
    
    wx.navigateTo({
      url: '/pages/favorites/favorites'
    })
  },

  // 我的认购
  onMyPurchases() {
    if (!this.checkLogin()) return
    
    wx.switchTab({
      url: '/pages/purchase/purchase'
    })
  },

  // 车位选购
  onParkingList() {
    wx.switchTab({
      url: '/pages/parking/parking'
    })
  },

  // 联系客服
  onContactService() {
    wx.showActionSheet({
      itemList: ['拨打电话', '复制电话号码'],
      success: (res) => {
        if (res.tapIndex === 0) {
          makePhoneCall('400-123-4567')
        } else if (res.tapIndex === 1) {
          copyToClipboard('400-123-4567', '电话号码已复制')
        }
      }
    })
  },

  // 意见反馈
  onFeedback() {
    wx.navigateTo({
      url: '/pages/feedback/feedback'
    })
  },

  // 关于我们
  onAbout() {
    wx.navigateTo({
      url: '/pages/about/about'
    })
  },

  // 设置
  onSettings() {
    wx.navigateTo({
      url: '/pages/settings/settings'
    })
  },

  // 检查更新
  onCheckUpdate() {
    wx.showLoading({ title: '检查中...' })
    
    // 模拟检查更新
    setTimeout(() => {
      wx.hideLoading()
      wx.showModal({
        title: '检查更新',
        content: '当前已是最新版本',
        showCancel: false
      })
    }, 1000)
  },

  // 清除缓存
  onClearCache() {
    wx.showModal({
      title: '清除缓存',
      content: '确定要清除所有缓存数据吗？',
      success: (res) => {
        if (res.confirm) {
          this.clearCache()
        }
      }
    })
  },

  // 执行清除缓存
  clearCache() {
    wx.showLoading({ title: '清除中...' })
    
    try {
      // 清除本地存储
      wx.clearStorageSync()
      
      // 重新设置必要的数据
      if (app.globalData.token) {
        wx.setStorageSync('token', app.globalData.token)
      }
      if (app.globalData.userInfo) {
        wx.setStorageSync('userInfo', app.globalData.userInfo)
      }
      
      setTimeout(() => {
        wx.hideLoading()
        app.showSuccess('缓存清除成功')
      }, 1000)
    } catch (error) {
      console.error('Clear cache error:', error)
      wx.hideLoading()
      app.showError('清除缓存失败')
    }
  },

  // 退出登录
  onLogout() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          this.logout()
        }
      }
    })
  },

  // 执行退出登录
  async logout() {
    try {
      wx.showLoading({ title: '退出中...' })
      
      // 调用退出登录API
      if (app.globalData.token) {
        await API.user.logout()
      }
      
      // 清除本地数据
      app.logout()
      
      wx.hideLoading()
      app.showSuccess('退出登录成功')
      
      // 跳转到登录页
      setTimeout(() => {
        wx.reLaunch({
          url: '/pages/login/login'
        })
      }, 1000)
    } catch (error) {
      console.error('Logout error:', error)
      wx.hideLoading()
      
      // 即使API调用失败，也要清除本地数据
      app.logout()
      
      wx.reLaunch({
        url: '/pages/login/login'
      })
    }
  },

  // 检查登录状态
  checkLogin() {
    if (!app.globalData.userInfo || !app.globalData.token) {
      wx.showModal({
        title: '提示',
        content: '请先登录',
        showCancel: false,
        success: () => {
          wx.navigateTo({
            url: '/pages/login/login'
          })
        }
      })
      return false
    }
    return true
  },

  // 下拉刷新
  onPullDownRefresh() {
    console.log('Pull down refresh')
    this.loadUserInfo()
    this.loadUserStats()
    this.loadSystemInfo()
    
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  },

  // 页面分享
  onShareAppMessage() {
    return {
      title: '恒兆公馆车位开盘',
      path: '/pages/index/index',
      imageUrl: '/images/share-bg.jpg'
    }
  },

  onShareTimeline() {
    return {
      title: '恒兆公馆车位开盘',
      query: '',
      imageUrl: '/images/share-bg.jpg'
    }
  },

  // 工具函数
  formatTime,
  copyToClipboard,
  makePhoneCall
})