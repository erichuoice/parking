// utils/api.js
// 简洁的API工具

const app = getApp();

class ApiClient {
  constructor() {
    this.baseURL = app.globalData.appConfig.apiBaseUrl;
    this.timeout = 10000;
  }

  // 通用请求方法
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
      } = options;

      // 显示加载提示
      if (showLoading) {
        wx.showLoading({
          title: loadingText,
          mask: true
        });
      }

      // 构建请求头
      const requestHeader = {
        'Content-Type': 'application/json',
        ...header
      };

      // 添加认证token
      const token = wx.getStorageSync('token');
      if (token) {
        requestHeader['Authorization'] = `Bearer ${token}`;
      }

      console.log(`[API] ${method} ${this.baseURL}${url}`);

      wx.request({
        url: this.baseURL + url,
        method: method,
        data: data,
        header: requestHeader,
        timeout: this.timeout,
        success: (res) => {
          if (showLoading) {
            wx.hideLoading();
          }

          console.log(`[API] 响应 ${res.statusCode}:`, res.data);

          const { statusCode, data: responseData } = res;

          if (statusCode === 200) {
            resolve(responseData);
          } else if (statusCode === 401) {
            // 未授权，清除登录状态
            app.logout();
            wx.showToast({
              title: '登录已过期，请重新登录',
              icon: 'none'
            });
            setTimeout(() => {
              wx.reLaunch({
                url: '/pages/login/login'
              });
            }, 1500);
            reject(new Error('未授权'));
          } else {
            // 尝试从后端响应中获取具体错误信息
            let errorMsg = responseData?.message || `请求失败 (${statusCode})`;

            // 创建包含后端数据的错误对象
            const error = new Error(errorMsg);
            error.data = responseData?.data || null;
            error.statusCode = statusCode;

            if (showError && statusCode !== 400) { // 400错误由调用方处理
              wx.showToast({
                title: errorMsg,
                icon: 'none'
              });
            }
            reject(error);
          }
        },
        fail: (err) => {
          if (showLoading) {
            wx.hideLoading();
          }

          console.error('[API] 请求失败:', err);

          let errorMsg = '网络异常，请检查网络连接';
          if (err.errMsg) {
            if (err.errMsg.includes('timeout')) {
              errorMsg = '请求超时，请重试';
            } else if (err.errMsg.includes('fail')) {
              errorMsg = '网络连接失败';
            }
          }

          if (showError) {
            wx.showToast({
              title: errorMsg,
              icon: 'none'
            });
          }

          reject(new Error(errorMsg));
        }
      });
    });
  }

  // GET请求
  get(url, data = {}, options = {}) {
    return this.request({
      url,
      method: 'GET',
      data,
      ...options
    });
  }

  // POST请求
  post(url, data = {}, options = {}) {
    return this.request({
      url,
      method: 'POST',
      data,
      ...options
    });
  }

  // PUT请求
  put(url, data = {}, options = {}) {
    return this.request({
      url,
      method: 'PUT',
      data,
      ...options
    });
  }

  // DELETE请求
  delete(url, data = {}, options = {}) {
    return this.request({
      url,
      method: 'DELETE',
      data,
      ...options
    });
  }
}

// 创建API实例
const api = new ApiClient();

// API接口定义
const API = {
  // 用户相关
  user: {
    // 登录相关
    sendCode: (data) => api.post('/api/auth/send-code', data),
    login: (data) => api.post('/api/auth/login', data),
    wxLogin: (data) => api.post('/api/auth/wx-login', data),
    wxPhoneLogin: (data) => api.post('/api/auth/wx-phone-login', data),
    logout: () => api.post('/api/auth/logout'),

    // 用户信息
    getProfile: () => api.get('/api/user/profile'),
    updateProfile: (data) => api.put('/api/user/profile', data),
    getStats: () => api.get('/api/user/stats'),

    // 认购记录
    getPurchases: (params) => api.get('/api/purchases', params),

    // 收藏记录
    getFavorites: (params) => api.get('/api/user/favorites', params)
  },

  // 车位相关
  parking: {
    // 车位列表和详情
    getList: (params) => api.get('/api/parkings', params),
    getDetail: (id) => api.get(`/api/parkings/${id}`),
    getByFloor: (floor, params) => api.get(`/api/parkings/floor/${floor}`, params),

    // 获取楼层信息
    getFloors: () => api.get('/api/parkings/floors'),

    // 获取统计数据
    getStats: () => api.get('/api/parkings/stats'),

    // 搜索车位
    search: (params) => api.get('/api/parkings/search', params)
  },

  // 收藏相关
  favorite: {
    add: (parkingId) => api.post('/api/favorites', { parking_id: parkingId }),
    remove: (parkingId) => api.delete('/api/favorites', { parking_id: parkingId }),
    check: (parkingId) => api.get(`/api/favorites/check/${parkingId}`),
    getList: (params) => api.get('/api/favorites', params)
  },

  // 认购相关
  purchase: {
    // 提交认购
    submit: (data) => api.post('/api/purchases', data),

    // 认购详情和操作
    getDetail: (id) => api.get(`/api/purchases/${id}`),
    cancel: (id) => api.delete(`/api/purchases/${id}`),
    confirm: (id) => api.post(`/api/purchases/${id}/confirm`),
    pay: (id, data) => api.post(`/api/purchases/${id}/pay`, data),

    // 获取认购列表
    getList: (params) => api.get('/api/purchases', params)
  },

  // 系统相关
  system: {
    // 系统设置
    getSettings: () => api.get('/api/system/settings'),
    updateSettings: (data) => api.put('/api/system/settings', data),

    // 系统时间
    getTime: () => api.get('/api/system/time'),

    // 系统统计
    getStats: () => api.get('/api/system/stats'),

    // 公告信息
    getNotices: () => api.get('/api/system/notices')
  }
};

module.exports = {
  API,
  api
};