// pages/purchase/purchase.js
const app = getApp()
const { API } = require('../../utils/api')
const { formatTime, formatPrice, getParkingStatusText, getParkingStatusColor } = require('../../utils/util')

Page({
  data: {
    loading: true,
    refreshing: false,
    purchases: [],
    stats: {
      total: 0,
      pending: 0,
      confirmed: 0,
      cancelled: 0
    },
    activeTab: 'all', // all, pending, confirmed, cancelled
    page: 1,
    hasMore: true,
    loadingMore: false,
    showDetail: false,
    selectedPurchase: null,
    wsConnected: false
  },

  onLoad(options) {
    console.log('Purchase page loaded with options:', options)
    this.checkLoginStatus()
  },

  onShow() {
    console.log('Purchase page shown')
    if (app.globalData.userInfo) {
      this.loadPurchases()
      this.loadStats()
    }
    this.setupWebSocket()
  },

  onHide() {
    console.log('Purchase page hidden')
    this.cleanupWebSocket()
  },

  onUnload() {
    console.log('Purchase page unloaded')
    this.cleanupWebSocket()
  },

  // 检查登录状态
  checkLoginStatus() {
    if (!app.globalData.userInfo || !app.globalData.token) {
      wx.showModal({
        title: '提示',
        content: '请先登录后查看认购记录',
        showCancel: false,
        success: () => {
          wx.switchTab({
            url: '/pages/login/login'
          })
        }
      })
      return false
    }
    return true
  },

  // 加载认购记录
  async loadPurchases(refresh = false) {
    if (!this.checkLoginStatus()) return

    try {
      if (refresh) {
        this.setData({
          refreshing: true,
          page: 1,
          hasMore: true
        })
      } else if (this.data.page === 1) {
        this.setData({ loading: true })
      } else {
        this.setData({ loadingMore: true })
      }

      const params = {
        page: refresh ? 1 : this.data.page,
        limit: 10
      }

      // 根据选中的标签过滤状态
      if (this.data.activeTab !== 'all') {
        params.status = this.data.activeTab
      }

      const response = await API.purchase.getMyPurchases(params)
      
      if (response.success) {
        const newPurchases = response.data.purchases || []
        const purchases = refresh || this.data.page === 1 
          ? newPurchases 
          : [...this.data.purchases, ...newPurchases]

        this.setData({
          purchases,
          hasMore: newPurchases.length >= params.limit,
          page: refresh ? 2 : this.data.page + 1
        })
      } else {
        throw new Error(response.message || '加载认购记录失败')
      }
    } catch (error) {
      console.error('Load purchases error:', error)
      app.showError(error.message || '加载认购记录失败')
    } finally {
      this.setData({
        loading: false,
        refreshing: false,
        loadingMore: false
      })
    }
  },

  // 加载统计数据
  async loadStats() {
    if (!this.checkLoginStatus()) return

    try {
      const response = await API.purchase.getMyStats()
      
      if (response.success) {
        this.setData({
          stats: response.data
        })
      }
    } catch (error) {
      console.error('Load stats error:', error)
    }
  },

  // 设置WebSocket
  setupWebSocket() {
    if (app.wsManager) {
      // 监听WebSocket连接状态
      wx.$on('wsConnected', this.onWebSocketConnected)
      wx.$on('wsDisconnected', this.onWebSocketDisconnected)
      
      // 监听认购更新
      wx.$on('purchaseUpdate', this.onPurchaseUpdate)
      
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
    wx.$off('purchaseUpdate', this.onPurchaseUpdate)
  },

  // WebSocket连接成功
  onWebSocketConnected() {
    this.setData({ wsConnected: true })
  },

  // WebSocket连接断开
  onWebSocketDisconnected() {
    this.setData({ wsConnected: false })
  },

  // 认购更新
  onPurchaseUpdate(data) {
    console.log('Purchase update received:', data)
    
    // 如果是当前用户的认购更新
    if (data.userId === app.globalData.userInfo.id) {
      // 重新加载数据
      this.loadPurchases(true)
      this.loadStats()
      
      // 显示提示
      if (data.type === 'status_change') {
        app.showSuccess(`认购状态已更新：${getParkingStatusText(data.status)}`)
      }
    }
  },

  // 切换标签
  onTabChange(e) {
    const tab = e.currentTarget.dataset.tab
    if (tab === this.data.activeTab) return

    this.setData({
      activeTab: tab,
      page: 1,
      hasMore: true,
      purchases: []
    })

    this.loadPurchases()
  },

  // 查看认购详情
  onViewDetail(e) {
    const purchase = e.currentTarget.dataset.purchase
    this.setData({
      selectedPurchase: purchase,
      showDetail: true
    })
  },

  // 关闭详情弹窗
  onCloseDetail() {
    this.setData({
      showDetail: false,
      selectedPurchase: null
    })
  },

  // 取消认购
  onCancelPurchase(e) {
    const purchaseId = e.currentTarget.dataset.id
    const purchase = this.data.purchases.find(p => p.id === purchaseId)
    
    if (!purchase) return

    wx.showModal({
      title: '确认取消',
      content: `确定要取消认购车位 ${purchase.parking_number} 吗？`,
      success: async (res) => {
        if (res.confirm) {
          await this.cancelPurchase(purchaseId)
        }
      }
    })
  },

  // 执行取消认购
  async cancelPurchase(purchaseId) {
    try {
      app.showLoading('取消中...')
      
      const response = await API.purchase.cancel(purchaseId)
      
      if (response.success) {
        app.showSuccess('取消认购成功')
        
        // 更新本地数据
        const purchases = this.data.purchases.map(p => {
          if (p.id === purchaseId) {
            return { ...p, status: 'cancelled' }
          }
          return p
        })
        
        this.setData({ purchases })
        
        // 重新加载统计数据
        this.loadStats()
        
        // 关闭详情弹窗
        if (this.data.showDetail && this.data.selectedPurchase?.id === purchaseId) {
          this.onCloseDetail()
        }
      } else {
        throw new Error(response.message || '取消认购失败')
      }
    } catch (error) {
      console.error('Cancel purchase error:', error)
      app.showError(error.message || '取消认购失败')
    } finally {
      wx.hideLoading()
    }
  },

  // 联系客服
  onContactService() {
    wx.makePhoneCall({
      phoneNumber: '400-123-4567',
      fail: (error) => {
        console.error('Make phone call error:', error)
        app.showError('拨打电话失败')
      }
    })
  },

  // 查看车位详情
  onViewParking(e) {
    const parkingId = e.currentTarget.dataset.parkingId
    wx.navigateTo({
      url: `/pages/parking-detail/parking-detail?id=${parkingId}`
    })
  },

  // 下拉刷新
  onPullDownRefresh() {
    console.log('Pull down refresh')
    this.loadPurchases(true)
    this.loadStats()
    
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  },

  // 上拉加载更多
  onReachBottom() {
    console.log('Reach bottom')
    if (this.data.hasMore && !this.data.loadingMore) {
      this.loadPurchases()
    }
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
  formatPrice,
  getParkingStatusText,
  getParkingStatusColor,

  // 获取认购状态文本
  getPurchaseStatusText(status) {
    const statusMap = {
      pending: '待确认',
      confirmed: '已确认',
      cancelled: '已取消',
      expired: '已过期'
    }
    return statusMap[status] || '未知状态'
  },

  // 获取认购状态颜色
  getPurchaseStatusColor(status) {
    const colorMap = {
      pending: '#FF9800',
      confirmed: '#4CAF50',
      cancelled: '#f44336',
      expired: '#999'
    }
    return colorMap[status] || '#999'
  },

  // 判断是否可以取消
  canCancel(purchase) {
    return purchase.status === 'pending' && new Date(purchase.expire_time) > new Date()
  }
})