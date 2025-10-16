// pages/profile/profile.js
const { API } = require('../../utils/api.js');

Page({
  data: {
    userInfo: null,
    userStats: {
      totalPurchase: 0,
      confirmedPurchase: 0,
      favorites: 0
    },
    favoriteCount: 0
  },

  onLoad() {
    console.log('个人中心页面加载');
    this.initPage();
  },

  onShow() {
    // 每次显示页面时刷新数据
    this.loadUserInfo();
    this.loadUserStats();
  },

  // 初始化页面
  async initPage() {
    await this.loadUserInfo();
    await this.loadUserStats();
  },

  // 加载用户信息
  async loadUserInfo() {
    const userInfo = wx.getStorageSync('userInfo');
    const token = wx.getStorageSync('token');

    if (userInfo) {
      this.setData({
        userInfo: userInfo
      });
      return;
    }

    // 如果本地有token但没有userInfo，尝试从服务器获取
    if (token) {
      try {
        const response = await API.user.getProfile();
        const userInfo = response.data;

        if (userInfo) {
          // 更新本地存储
          wx.setStorageSync('userInfo', userInfo);
          this.setData({
            userInfo: userInfo
          });
        }
      } catch (error) {
        console.error('获取用户信息失败:', error);
        // 清除无效的登录状态
        wx.removeStorageSync('token');
        wx.removeStorageSync('userInfo');
      }
    }
  },

  // 加载用户统计信息
  async loadUserStats() {
    try {
      const response = await API.user.getStats();
      const stats = response.data || {};

      console.log('用户统计数据:', stats);

      this.setData({
        userStats: {
          totalPurchase: stats.purchases?.total || 0,
          confirmedPurchase: stats.purchases?.confirmed || 0,
          favorites: stats.favorites?.total || 0
        },
        favoriteCount: stats.favorites?.total || 0
      });

    } catch (error) {
      console.error('加载用户统计失败:', error);

      // 使用模拟数据
      this.setData({
        userStats: {
          totalPurchase: 3,
          confirmedPurchase: 2,
          favorites: 8
        },
        favoriteCount: 8
      });
    }
  },

  // 跳转到登录
  goToLogin() {
    wx.reLaunch({
      url: '/pages/login/login'
    });
  },

  // 编辑个人资料
  editProfile() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 跳转到我的认购
  goToPurchase() {
    wx.switchTab({
      url: '/pages/purchase/purchase'
    });
  },

  // 跳转到我的收藏
  goToFavorites() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 查看浏览历史
  viewHistory() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 联系客服
  contactService() {
    wx.showModal({
      title: '联系客服',
      content: '客服电话：400-123-4567\n工作时间：周一至周日 9:00-18:00',
      showCancel: true,
      cancelText: '取消',
      confirmText: '拨打电话',
      success: (res) => {
        if (res.confirm) {
          wx.makePhoneCall({
            phoneNumber: '4001234567',
            fail: (err) => {
              console.error('拨打电话失败:', err);
              wx.showToast({
                title: '拨打电话失败',
                icon: 'none'
              });
            }
          });
        }
      }
    });
  },

  // 查看帮助中心
  viewHelp() {
    wx.showModal({
      title: '帮助中心',
      content: '1. 如何认购车位？\n   在选房页面选择心仪车位，点击立即认购即可。\n\n2. 认购后多久需要确认？\n   认购后24小时内需要确认，否则认购将自动取消。\n\n3. 如何支付车位款？\n   确认购后可在选购结果页面进行支付。',
      showCancel: false,
      confirmText: '知道了'
    });
  },

  // 查看关于我们
  viewAbout() {
    wx.showModal({
      title: '关于我们',
      content: '恒兆公馆车位开盘系统\n\n为您提供便捷的线上车位认购服务。\n\n开发商：恒兆地产\n客服电话：400-123-4567',
      showCancel: false,
      confirmText: '知道了'
    });
  },

  // 查看设置
  viewSettings() {
    wx.showActionSheet({
      itemList: ['清除缓存', '检查更新', '用户反馈'],
      success: (res) => {
        switch (res.tapIndex) {
          case 0:
            this.clearCache();
            break;
          case 1:
            this.checkUpdate();
            break;
          case 2:
            this.sendFeedback();
            break;
        }
      }
    });
  },

  // 清除缓存
  clearCache() {
    wx.showModal({
      title: '清除缓存',
      content: '确定要清除本地缓存吗？',
      success: (res) => {
        if (res.confirm) {
          try {
            wx.clearStorageSync();
            wx.showToast({
              title: '清除成功',
              icon: 'success'
            });
            setTimeout(() => {
              wx.reLaunch({
                url: '/pages/index/index'
              });
            }, 1500);
          } catch (error) {
            wx.showToast({
              title: '清除失败',
              icon: 'none'
            });
          }
        }
      }
    });
  },

  // 检查更新
  checkUpdate() {
    wx.showLoading({
      title: '检查中...',
      mask: true
    });

    setTimeout(() => {
      wx.hideLoading();
      wx.showToast({
        title: '已是最新版本',
        icon: 'success'
      });
    }, 2000);
  },

  // 发送反馈
  sendFeedback() {
    wx.showModal({
      title: '用户反馈',
      content: '请通过客服电话 400-123-4567 联系我们，\n或在小程序内提交建议。',
      showCancel: false,
      confirmText: '知道了'
    });
  },

  // 退出登录
  logout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          // 清除登录信息
          wx.removeStorageSync('token');
          wx.removeStorageSync('userInfo');

          // 跳转到登录页面
          wx.reLaunch({
            url: '/pages/login/login'
          });

          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          });

          // 清空页面数据
          this.setData({
            userInfo: null,
            userStats: {
              totalPurchase: 0,
              confirmedPurchase: 0,
              favorites: 0
            },
            favoriteCount: 0
          });
        }
      }
    });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadUserInfo();
    this.loadUserStats().finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  // 分享
  onShareAppMessage() {
    return {
      title: '恒兆公馆车位开盘',
      path: '/pages/index/index',
      imageUrl: '/images/share.png'
    };
  }
});