// app.js
App({
  globalData: {
    userInfo: null,
    token: null,
    appConfig: {
      apiBaseUrl: 'http://127.0.0.1:5001',
      wsUrl: 'ws://127.0.0.1:5001'
    }
  },

  onLaunch() {
    console.log('小程序启动');
    // 先从本地存储恢复数据，再初始化
    this.restoreFromStorage();
    this.initUserInfo();
  },

  onShow() {
    this.checkLoginStatus();
  },

  // 从本地存储恢复数据
  restoreFromStorage() {
    try {
      // 检查并恢复token
      const storedToken = wx.getStorageSync('token');
      if (storedToken) {
        console.log('从本地存储恢复token');
      }

      // 检查并恢复用户信息
      const storedUserInfo = wx.getStorageSync('userInfo');
      if (storedUserInfo) {
        console.log('从本地存储恢复用户信息');
      }

      // 如果有完整的登录信息，则恢复成功
      if (storedToken && storedUserInfo) {
        console.log('登录状态恢复成功');
        return true;
      } else {
        console.log('本地存储中无登录信息');
        return false;
      }
    } catch (error) {
      console.error('恢复存储数据失败:', error);
      return false;
    }
  },

  // 初始化用户信息（现在只做初始化，不覆盖存储数据）
  initUserInfo() {
    // 这里可以做一些其他初始化工作，但不要覆盖存储的数据
    console.log('用户信息初始化完成');
  },

  // 检查登录状态
  checkLoginStatus() {
    const token = wx.getStorageSync('token');
    if (!token) {
      console.log('用户未登录');
      return false;
    }

    // 验证token是否有效
    wx.request({
      url: `${this.globalData.appConfig.apiBaseUrl}/api/user/profile`,
      method: 'GET',
      header: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      success: (response) => {
        if (response.statusCode === 200 && response.data.success) {
          console.log('Token验证成功');
        } else {
          console.log('Token已过期或无效');
          this.clearLoginInfo();
        }
      },
      fail: (error) => {
        console.log('Token验证失败:', error);
        this.clearLoginInfo();
      }
    });

    return true; // 暂时返回true，让用户可以继续使用
  },

  // 设置用户信息
  setUserInfo(userInfo, token) {
    // 保存到本地存储
    try {
      wx.setStorageSync('userInfo', userInfo);
      wx.setStorageSync('token', token);
    } catch (error) {
      console.error('保存用户信息失败:', error);
    }
  },

  // 清除登录信息
  clearLoginInfo() {
    // 清除本地存储
    try {
      wx.removeStorageSync('userInfo');
      wx.removeStorageSync('token');
    } catch (error) {
      console.error('清除登录信息失败:', error);
    }
  },

  // 退出登录
  logout() {
    this.clearLoginInfo();
    wx.reLaunch({
      url: '/pages/login/login'
    });
  },

  // 显示加载提示
  showLoading(title = '加载中...') {
    wx.showLoading({
      title,
      mask: true
    });
  },

  // 隐藏加载提示
  hideLoading() {
    wx.hideLoading();
  },

  // 显示成功提示
  showSuccess(title, duration = 2000) {
    wx.showToast({
      title,
      icon: 'success',
      duration
    });
  },

  // 显示错误提示
  showError(title, duration = 2000) {
    wx.showToast({
      title,
      icon: 'none',
      duration
    });
  }
});