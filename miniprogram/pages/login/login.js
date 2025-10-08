// pages/login/login.js
const { API } = require('../../utils/api')
const { formatTime } = require('../../utils/util')

Page({
  data: {
    canIUse: wx.canIUse('button.open-type.getUserInfo'),
    hasUserInfo: false,
    userInfo: {},
    loading: false,
    agreementChecked: false,
    showAgreement: false,
    agreementType: 'user' // 'user' | 'privacy'
  },

  onLoad(options) {
    console.log('登录页面加载', options)
    
    // 检查是否已经登录
    if (getApp().globalData.isLoggedIn) {
      this.redirectToIndex()
      return
    }

    // 检查是否支持获取用户信息
    if (wx.getUserProfile) {
      this.setData({
        canIUse: true
      })
    }

    // 检查登录状态
    this.checkLoginStatus()
  },

  onShow() {
    // 页面显示时检查登录状态
    if (getApp().globalData.isLoggedIn) {
      this.redirectToIndex()
    }
  },

  /**
   * 检查登录状态
   */
  checkLoginStatus() {
    const app = getApp()
    if (app.globalData.token) {
      // 验证token有效性
      API.user.getProfile({
        showLoading: false,
        showError: false
      }).then(res => {
        if (res.code === 0) {
          app.globalData.isLoggedIn = true
          app.globalData.userInfo = res.data
          this.redirectToIndex()
        } else {
          // token无效，清除登录状态
          app.logout()
        }
      }).catch(err => {
        console.log('token验证失败:', err)
        app.logout()
      })
    }
  },

  /**
   * 微信授权登录
   */
  onWxLogin() {
    if (!this.data.agreementChecked) {
      wx.showToast({
        title: '请先同意用户协议和隐私政策',
        icon: 'none'
      })
      return
    }

    if (this.data.loading) {
      return
    }

    this.setData({ loading: true })

    // 先获取用户信息，然后获取登录凭证
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (profileRes) => {
        console.log('获取用户信息成功:', profileRes)
        
        // 获取微信登录凭证
        wx.login({
          success: (loginRes) => {
            if (loginRes.code) {
              // 发送登录请求到后端
              this.sendLoginRequest({
                code: loginRes.code,
                userInfo: profileRes.userInfo,
                encryptedData: profileRes.encryptedData,
                iv: profileRes.iv
              })
            } else {
              console.error('微信登录失败:', loginRes.errMsg)
              this.setData({ loading: false })
              wx.showToast({
                title: '微信登录失败',
                icon: 'none'
              })
            }
          },
          fail: (err) => {
            console.error('微信登录失败:', err)
            this.setData({ loading: false })
            wx.showToast({
              title: '微信登录失败',
              icon: 'none'
            })
          }
        })
      },
      fail: (err) => {
        console.error('获取用户信息失败:', err)
        this.setData({ loading: false })
        
        if (err.errMsg.includes('auth deny')) {
          wx.showModal({
            title: '提示',
            content: '需要您的授权才能正常使用小程序功能',
            showCancel: false
          })
        } else {
          wx.showToast({
            title: '获取用户信息失败',
            icon: 'none'
          })
        }
      }
    })
  },

  /**
   * 发送登录请求
   */
  sendLoginRequest(loginData) {
    API.user.wxLogin(loginData).then(res => {
      console.log('登录成功:', res)
      
      if (res.code === 0) {
        const app = getApp()
        
        // 保存登录信息
        app.globalData.token = res.data.token
        app.globalData.userInfo = res.data.userInfo
        app.globalData.isLoggedIn = true
        
        // 保存到本地存储
        wx.setStorageSync('token', res.data.token)
        wx.setStorageSync('userInfo', res.data.userInfo)
        
        this.setData({
          loading: false,
          hasUserInfo: true,
          userInfo: res.data.userInfo
        })
        
        wx.showToast({
          title: '登录成功',
          icon: 'success'
        })
        
        // 延迟跳转，让用户看到成功提示
        setTimeout(() => {
          this.redirectToIndex()
        }, 1500)
        
        // 连接WebSocket
        const { ws } = require('../../utils/api')
        ws.connect()
        
      } else {
        this.setData({ loading: false })
        wx.showToast({
          title: res.message || '登录失败',
          icon: 'none'
        })
      }
    }).catch(err => {
      console.error('登录请求失败:', err)
      this.setData({ loading: false })
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      })
    })
  },

  /**
   * 跳转到首页
   */
  redirectToIndex() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  /**
   * 切换协议同意状态
   */
  onAgreementChange(e) {
    this.setData({
      agreementChecked: e.detail.value.length > 0
    })
  },

  /**
   * 显示协议
   */
  onShowAgreement(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      showAgreement: true,
      agreementType: type
    })
  },

  /**
   * 关闭协议弹窗
   */
  onCloseAgreement() {
    this.setData({
      showAgreement: false
    })
  },

  /**
   * 获取手机号（备用方案）
   */
  onGetPhoneNumber(e) {
    console.log('获取手机号:', e)
    
    if (e.detail.errMsg === 'getPhoneNumber:ok') {
      // 可以在这里处理手机号授权
      console.log('手机号授权成功')
    } else {
      console.log('手机号授权失败')
    }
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
      title: '恒兆公馆车位开盘',
      path: '/pages/login/login',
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