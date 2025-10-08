// pages/index/index.js
const { API, ws } = require('../../utils/api')
const { formatTime, formatCountdown, getTimeDiff } = require('../../utils/util')

Page({
  data: {
    // 用户信息
    userInfo: {},
    isLoggedIn: false,
    
    // 开盘倒计时
    countdown: {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0
    },
    countdownText: '',
    isOpeningTime: false,
    openingTime: null,
    
    // 统计数据
    stats: {
      totalParkings: 0,
      availableParkings: 0,
      soldParkings: 0,
      onlineUsers: 0
    },
    
    // 公告列表
    notices: [],
    currentNoticeIndex: 0,
    
    // 热门车位
    hotParkings: [],
    
    // 页面状态
    loading: true,
    refreshing: false,
    
    // WebSocket连接状态
    wsConnected: false,
    
    // 定时器
    countdownTimer: null,
    noticeTimer: null
  },

  onLoad(options) {
    console.log('首页加载', options)
    
    // 检查登录状态
    this.checkLoginStatus()
    
    // 初始化页面数据
    this.initPageData()
    
    // 监听WebSocket事件
    this.setupWebSocketListeners()
  },

  onShow() {
    // 页面显示时刷新数据
    if (this.data.isLoggedIn) {
      this.refreshData()
    }
    
    // 启动倒计时
    this.startCountdown()
    
    // 启动公告轮播
    this.startNoticeCarousel()
  },

  onHide() {
    // 页面隐藏时清除定时器
    this.stopCountdown()
    this.stopNoticeCarousel()
  },

  onUnload() {
    // 页面卸载时清理资源
    this.stopCountdown()
    this.stopNoticeCarousel()
    this.removeWebSocketListeners()
  },

  /**
   * 检查登录状态
   */
  checkLoginStatus() {
    const app = getApp()
    const isLoggedIn = app.globalData.isLoggedIn
    const userInfo = app.globalData.userInfo
    
    this.setData({
      isLoggedIn: isLoggedIn,
      userInfo: userInfo || {}
    })
    
    if (!isLoggedIn) {
      // 未登录，跳转到登录页
      wx.reLaunch({
        url: '/pages/login/login'
      })
    }
  },

  /**
   * 初始化页面数据
   */
  async initPageData() {
    try {
      // 并行获取数据
      const [systemRes, statsRes, noticesRes, hotParkingsRes] = await Promise.all([
        API.system.getSettings({ showLoading: false }),
        API.system.getStats({ showLoading: false }),
        API.system.getNotices({ showLoading: false, limit: 5 }),
        API.parking.getList({ showLoading: false, limit: 6, sort: 'hot' })
      ])
      
      // 处理系统设置
      if (systemRes.code === 0) {
        const settings = systemRes.data
        const app = getApp()
        
        // 更新全局开盘时间
        if (settings.opening_time) {
          app.globalData.openingTime = new Date(settings.opening_time)
          this.setData({
            openingTime: new Date(settings.opening_time)
          })
        }
      }
      
      // 处理统计数据
      if (statsRes.code === 0) {
        this.setData({
          stats: statsRes.data
        })
      }
      
      // 处理公告数据
      if (noticesRes.code === 0) {
        this.setData({
          notices: noticesRes.data.list || []
        })
      }
      
      // 处理热门车位
      if (hotParkingsRes.code === 0) {
        this.setData({
          hotParkings: hotParkingsRes.data.list || []
        })
      }
      
    } catch (err) {
      console.error('初始化页面数据失败:', err)
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 刷新数据
   */
  async refreshData() {
    if (this.data.refreshing) return
    
    this.setData({ refreshing: true })
    
    try {
      await this.initPageData()
    } catch (err) {
      console.error('刷新数据失败:', err)
    } finally {
      this.setData({ refreshing: false })
    }
  },

  /**
   * 启动倒计时
   */
  startCountdown() {
    if (this.data.countdownTimer) {
      clearInterval(this.data.countdownTimer)
    }
    
    const timer = setInterval(() => {
      this.updateCountdown()
    }, 1000)
    
    this.setData({ countdownTimer: timer })
    this.updateCountdown()
  },

  /**
   * 停止倒计时
   */
  stopCountdown() {
    if (this.data.countdownTimer) {
      clearInterval(this.data.countdownTimer)
      this.setData({ countdownTimer: null })
    }
  },

  /**
   * 更新倒计时
   */
  updateCountdown() {
    const openingTime = this.data.openingTime || getApp().globalData.openingTime
    
    if (!openingTime) {
      this.setData({
        countdownText: '开盘时间待定',
        isOpeningTime: false
      })
      return
    }
    
    const now = new Date()
    const timeDiff = getTimeDiff(now, openingTime)
    
    if (timeDiff <= 0) {
      // 已经开盘
      this.setData({
        countdownText: '正在开盘中',
        isOpeningTime: true,
        countdown: { days: 0, hours: 0, minutes: 0, seconds: 0 }
      })
    } else {
      // 未开盘，显示倒计时
      const countdown = formatCountdown(timeDiff)
      let countdownText = ''
      
      if (countdown.days > 0) {
        countdownText = `${countdown.days}天${countdown.hours}小时${countdown.minutes}分${countdown.seconds}秒`
      } else if (countdown.hours > 0) {
        countdownText = `${countdown.hours}小时${countdown.minutes}分${countdown.seconds}秒`
      } else {
        countdownText = `${countdown.minutes}分${countdown.seconds}秒`
      }
      
      this.setData({
        countdown: countdown,
        countdownText: countdownText,
        isOpeningTime: false
      })
    }
  },

  /**
   * 启动公告轮播
   */
  startNoticeCarousel() {
    if (this.data.notices.length <= 1) return
    
    if (this.data.noticeTimer) {
      clearInterval(this.data.noticeTimer)
    }
    
    const timer = setInterval(() => {
      const currentIndex = this.data.currentNoticeIndex
      const nextIndex = (currentIndex + 1) % this.data.notices.length
      
      this.setData({
        currentNoticeIndex: nextIndex
      })
    }, 3000)
    
    this.setData({ noticeTimer: timer })
  },

  /**
   * 停止公告轮播
   */
  stopNoticeCarousel() {
    if (this.data.noticeTimer) {
      clearInterval(this.data.noticeTimer)
      this.setData({ noticeTimer: null })
    }
  },

  /**
   * 设置WebSocket监听
   */
  setupWebSocketListeners() {
    // 监听连接状态
    ws.on('connect', () => {
      console.log('WebSocket连接成功')
      this.setData({ wsConnected: true })
    })
    
    ws.on('close', () => {
      console.log('WebSocket连接断开')
      this.setData({ wsConnected: false })
    })
    
    // 监听统计数据更新
    ws.on('statsUpdate', (data) => {
      console.log('收到统计数据更新:', data)
      this.setData({ stats: data })
    })
    
    // 监听倒计时同步
    ws.on('countdownSync', (data) => {
      console.log('收到倒计时同步:', data)
      if (data.opening_time) {
        this.setData({
          openingTime: new Date(data.opening_time)
        })
      }
    })
    
    // 监听系统通知
    ws.on('systemNotice', (data) => {
      console.log('收到系统通知:', data)
      wx.showModal({
        title: data.title || '系统通知',
        content: data.content,
        showCancel: false
      })
    })
  },

  /**
   * 移除WebSocket监听
   */
  removeWebSocketListeners() {
    ws.off('connect')
    ws.off('close')
    ws.off('statsUpdate')
    ws.off('countdownSync')
    ws.off('systemNotice')
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.refreshData().finally(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 跳转到选房页面
   */
  onGoToParking() {
    if (!this.data.isOpeningTime) {
      wx.showModal({
        title: '提示',
        content: '开盘尚未开始，请耐心等待',
        showCancel: false
      })
      return
    }
    
    wx.switchTab({
      url: '/pages/parking/parking'
    })
  },

  /**
   * 查看公告详情
   */
  onViewNotice(e) {
    const index = e.currentTarget.dataset.index || this.data.currentNoticeIndex
    const notice = this.data.notices[index]
    
    if (!notice) return
    
    wx.navigateTo({
      url: `/pages/notice/notice?id=${notice.id}`
    })
  },

  /**
   * 查看车位详情
   */
  onViewParking(e) {
    const id = e.currentTarget.dataset.id
    
    wx.navigateTo({
      url: `/pages/parking/detail?id=${id}`
    })
  },

  /**
   * 查看更多热门车位
   */
  onViewMoreParkings() {
    wx.switchTab({
      url: '/pages/parking/parking'
    })
  },

  /**
   * 联系客服
   */
  onContactService() {
    wx.makePhoneCall({
      phoneNumber: '400-123-4567',
      fail: (err) => {
        console.error('拨打电话失败:', err)
        wx.showToast({
          title: '拨打失败',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 分享页面
   */
  onShareAppMessage() {
    return {
      title: '恒兆公馆车位开盘，优质车位等你来选！',
      path: '/pages/index/index',
      imageUrl: '/images/share-cover.jpg'
    }
  },

  /**
   * 分享到朋友圈
   */
  onShareTimeline() {
    return {
      title: '恒兆公馆车位开盘',
      imageUrl: '/images/share-cover.jpg'
    }
  }
})