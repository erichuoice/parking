// app.js
const { API, WebSocketManager } = require('./utils/api.js');

App({
  globalData: {
    userInfo: null,
    token: null,
    systemInfo: null,
    wsManager: null,
    appConfig: {
      version: '1.0.0',
      apiBaseUrl: 'http://127.0.0.1:5001',
      wsUrl: 'ws://127.0.0.1:5001',
      debug: true
    }
  },

  onLaunch(options) {
    console.log('小程序启动', options);
    
    // 初始化系统信息
    this.initSystemInfo();
    
    // 检查更新
    this.checkForUpdate();
    
    // 初始化用户信息
    this.initUserInfo();
    
    // 初始化WebSocket
    this.initWebSocket();
    
    // 监听网络状态
    this.watchNetworkStatus();
  },

  onShow(options) {
    console.log('小程序显示', options);
    
    // 检查登录状态
    this.checkLoginStatus();
    
    // 重连WebSocket
    this.reconnectWebSocket();
  },

  onHide() {
    console.log('小程序隐藏');
    
    // 断开WebSocket连接
    if (this.globalData.wsManager) {
      this.globalData.wsManager.disconnect();
    }
  },

  onError(error) {
    console.error('小程序错误:', error);
    
    // 错误上报
    this.reportError(error);
  },

  onUnhandledRejection(res) {
    console.error('未处理的Promise拒绝:', res);
    
    // 错误上报
    this.reportError(res.reason);
  },

  // 初始化系统信息
  initSystemInfo() {
    try {
      const systemInfo = wx.getSystemInfoSync();
      this.globalData.systemInfo = systemInfo;
      
      console.log('系统信息:', systemInfo);
      
      // 设置状态栏高度
      const statusBarHeight = systemInfo.statusBarHeight || 0;
      const menuButton = wx.getMenuButtonBoundingClientRect();
      const navigationBarHeight = (menuButton.top - statusBarHeight) * 2 + menuButton.height;
      
      this.globalData.systemInfo.navigationBarHeight = navigationBarHeight;
      this.globalData.systemInfo.totalTopHeight = statusBarHeight + navigationBarHeight;
      
    } catch (error) {
      console.error('获取系统信息失败:', error);
    }
  },

  // 检查更新
  checkForUpdate() {
    if (wx.canIUse('getUpdateManager')) {
      const updateManager = wx.getUpdateManager();
      
      updateManager.onCheckForUpdate((res) => {
        console.log('检查更新结果:', res.hasUpdate);
      });
      
      updateManager.onUpdateReady(() => {
        wx.showModal({
          title: '更新提示',
          content: '新版本已经准备好，是否重启应用？',
          success: (res) => {
            if (res.confirm) {
              updateManager.applyUpdate();
            }
          }
        });
      });
      
      updateManager.onUpdateFailed(() => {
        wx.showModal({
          title: '更新失败',
          content: '新版本下载失败，请检查网络后重试',
          showCancel: false
        });
      });
    }
  },

  // 初始化用户信息
  initUserInfo() {
    try {
      const token = wx.getStorageSync('token');
      const userInfo = wx.getStorageSync('userInfo');
      
      if (token && userInfo) {
        this.globalData.token = token;
        this.globalData.userInfo = userInfo;
        
        // 验证token有效性
        this.validateToken();
      }
    } catch (error) {
      console.error('初始化用户信息失败:', error);
    }
  },

  // 验证token有效性
  async validateToken() {
    try {
      const response = await API.user.profile();
      
      if (response.code === 200) {
        this.globalData.userInfo = response.data;
        wx.setStorageSync('userInfo', response.data);
      } else if (response.code === 401) {
        // token无效，清除登录信息
        this.clearLoginInfo();
      }
    } catch (error) {
      console.error('验证token失败:', error);
    }
  },

  // 初始化WebSocket
  initWebSocket() {
    try {
      this.globalData.wsManager = WebSocketManager.getInstance();
      
      // 监听连接状态
      this.globalData.wsManager.on('connection_status', (connected) => {
        console.log('WebSocket连接状态:', connected);
      });
      
      // 监听错误
      this.globalData.wsManager.on('error', (error) => {
        console.error('WebSocket错误:', error);
      });
      
      // 如果已登录，立即连接
      if (this.globalData.token) {
        this.globalData.wsManager.connect();
      }
    } catch (error) {
      console.error('初始化WebSocket失败:', error);
    }
  },

  // 重连WebSocket
  reconnectWebSocket() {
    if (this.globalData.token && this.globalData.wsManager) {
      if (!this.globalData.wsManager.isConnected()) {
        this.globalData.wsManager.connect();
      }
    }
  },

  // 监听网络状态
  watchNetworkStatus() {
    wx.onNetworkStatusChange((res) => {
      console.log('网络状态变化:', res);
      
      if (res.isConnected) {
        // 网络恢复，重连WebSocket
        this.reconnectWebSocket();
      } else {
        // 网络断开
        wx.showToast({
          title: '网络连接断开',
          icon: 'none'
        });
      }
    });
  },

  // 检查登录状态
  checkLoginStatus() {
    const token = wx.getStorageSync('token');
    
    if (!token) {
      // 未登录，跳转到登录页
      const pages = getCurrentPages();
      const currentPage = pages[pages.length - 1];
      
      if (currentPage && currentPage.route !== 'pages/login/login') {
        wx.redirectTo({
          url: '/pages/login/login'
        });
      }
      
      return false;
    }
    
    return true;
  },

  // 设置用户信息
  setUserInfo(userInfo, token) {
    this.globalData.userInfo = userInfo;
    this.globalData.token = token;
    
    // 保存到本地存储
    wx.setStorageSync('userInfo', userInfo);
    wx.setStorageSync('token', token);
    
    // 连接WebSocket
    if (this.globalData.wsManager) {
      this.globalData.wsManager.connect();
    }
  },

  // 清除登录信息
  clearLoginInfo() {
    this.globalData.userInfo = null;
    this.globalData.token = null;
    
    // 清除本地存储
    wx.removeStorageSync('userInfo');
    wx.removeStorageSync('token');
    
    // 断开WebSocket
    if (this.globalData.wsManager) {
      this.globalData.wsManager.disconnect();
    }
  },

  // 退出登录
  async logout() {
    try {
      // 调用退出登录API
      await API.user.logout();
    } catch (error) {
      console.error('退出登录失败:', error);
    } finally {
      // 清除登录信息
      this.clearLoginInfo();
      
      // 跳转到登录页
      wx.reLaunch({
        url: '/pages/login/login'
      });
    }
  },

  // 错误上报
  reportError(error) {
    try {
      const errorInfo = {
        error: error.toString(),
        stack: error.stack || '',
        userAgent: this.globalData.systemInfo?.system || '',
        version: this.globalData.appConfig.version,
        timestamp: new Date().toISOString(),
        userId: this.globalData.userInfo?.id || null
      };
      
      // 这里可以调用错误上报API
      console.log('错误信息:', errorInfo);
      
      // 如果是生产环境，可以上报到服务器
      if (!this.globalData.appConfig.debug) {
        // API.system.reportError(errorInfo);
      }
    } catch (reportError) {
      console.error('错误上报失败:', reportError);
    }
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
  },

  // 显示确认对话框
  showConfirm(options) {
    return new Promise((resolve) => {
      wx.showModal({
        title: options.title || '提示',
        content: options.content || '',
        showCancel: options.showCancel !== false,
        cancelText: options.cancelText || '取消',
        confirmText: options.confirmText || '确定',
        success: (res) => {
          resolve(res.confirm);
        },
        fail: () => {
          resolve(false);
        }
      });
    });
  },

  // 格式化时间
  formatTime(timestamp, format = 'YYYY-MM-DD HH:mm:ss') {
    if (!timestamp) return '';
    
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    const second = String(date.getSeconds()).padStart(2, '0');
    
    return format
      .replace('YYYY', year)
      .replace('MM', month)
      .replace('DD', day)
      .replace('HH', hour)
      .replace('mm', minute)
      .replace('ss', second);
  },

  // 格式化价格
  formatPrice(price) {
    if (!price) return '0';
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  },

  // 防抖函数
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  // 节流函数
  throttle(func, limit) {
    let inThrottle;
    return function() {
      const args = arguments;
      const context = this;
      if (!inThrottle) {
        func.apply(context, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }
});