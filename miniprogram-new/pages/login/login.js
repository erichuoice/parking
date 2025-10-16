// pages/login/login.js
const { API } = require('../../utils/api.js');

Page({
  data: {
    hasUserInfo: false,
    userInfo: {},
    loading: false,
    agreementChecked: false,
    showAgreement: false,
    agreementType: 'user' // 'user' | 'privacy'
  },

  onLoad() {
    console.log('登录页面加载');
    this.checkLoginStatus();
  },

  onShow() {
    // 页面显示时检查登录状态
    const token = wx.getStorageSync('token');
    const userInfo = wx.getStorageSync('userInfo');
    if (token && userInfo) {
      this.redirectToIndex();
    }
  },

  // 检查登录状态
  checkLoginStatus() {
    const token = wx.getStorageSync('token');
    const userInfo = wx.getStorageSync('userInfo');
    if (token && userInfo) {
      // 验证token有效性
      API.user.getProfile({
        showLoading: false,
        showError: false
      }).then(res => {
        if (res && res.code === 0) {
          this.setData({
            hasUserInfo: true,
            userInfo: res.data
          });
          setTimeout(() => {
            this.redirectToIndex();
          }, 1000);
        } else {
          // token无效，清除登录状态
          wx.removeStorageSync('token');
          wx.removeStorageSync('userInfo');
        }
      }).catch(err => {
        console.log('token验证失败:', err);
        wx.removeStorageSync('token');
        wx.removeStorageSync('userInfo');
      });
    }
  },

  // 获取微信手机号
  async onGetPhoneNumber(e) {
    console.log('获取手机号授权结果:', e);

    if (!this.data.agreementChecked) {
      wx.showToast({
        title: '请先同意用户协议和隐私政策',
        icon: 'none'
      });
      return;
    }

    if (e.detail.errMsg !== 'getPhoneNumber:ok') {
      console.log('用户拒绝授权手机号');
      wx.showToast({
        title: '需要手机号授权才能登录',
        icon: 'none'
      });
      return;
    }

    if (this.data.loading) {
      return;
    }

    this.setData({ loading: true });

    try {
      // 获取微信登录凭证
      const loginRes = await new Promise((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject
        });
      });

      if (!loginRes.code) {
        throw new Error('获取微信登录凭证失败');
      }

      // 发送手机号登录请求
      const response = await API.user.wxPhoneLogin({
        code: loginRes.code,
        encryptedData: e.detail.encryptedData,
        iv: e.detail.iv
      });

      console.log('手机号登录成功:', response);

      if (response && response.code === 0 && response.data) {
        const app = getApp();

        // 检查必要的数据是否存在
        if (!response.data.token || !response.data.userInfo) {
          console.error('登录响应数据不完整:', response.data);
          this.setData({ loading: false });
          wx.showToast({
            title: '登录数据异常',
            icon: 'none'
          });
          return;
        }

        // 保存到本地存储
        try {
          wx.setStorageSync('token', response.data.token);
          wx.setStorageSync('userInfo', response.data.userInfo);
        } catch (e) {
          console.warn('保存登录信息到本地存储失败:', e);
        }

        this.setData({
          loading: false,
          hasUserInfo: true,
          userInfo: response.data.userInfo
        });

        wx.showToast({
          title: '登录成功',
          icon: 'success'
        });

        // 延迟跳转，让用户看到成功提示
        setTimeout(() => {
          this.redirectToIndex();
        }, 1500);

      } else {
        this.setData({ loading: false });
        wx.showToast({
          title: (response && response.message) || '登录失败',
          icon: 'none'
        });
      }

    } catch (error) {
      console.error('手机号登录失败:', error);
      this.setData({ loading: false });
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      });
    }
  },

  // 微信授权登录（备用方案）
  async onWxLogin() {
    if (!this.data.agreementChecked) {
      wx.showToast({
        title: '请先同意用户协议和隐私政策',
        icon: 'none'
      });
      return;
    }

    if (this.data.loading) {
      return;
    }

    this.setData({ loading: true });

    try {
      // 获取微信登录凭证
      const loginRes = await new Promise((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject
        });
      });

      if (!loginRes.code) {
        throw new Error('获取微信登录凭证失败');
      }

      // 发送登录请求
      const response = await API.user.wxLogin({
        code: loginRes.code
      });

      console.log('微信登录成功:', response);

      if (response && response.code === 0 && response.data) {
        const app = getApp();

        if (!response.data.token || !response.data.userInfo) {
          console.error('登录响应数据不完整:', response.data);
          this.setData({ loading: false });
          wx.showToast({
            title: '登录数据异常',
            icon: 'none'
          });
          return;
        }

        // 保存到本地存储
        try {
          wx.setStorageSync('token', response.data.token);
          wx.setStorageSync('userInfo', response.data.userInfo);
        } catch (e) {
          console.warn('保存登录信息到本地存储失败:', e);
        }

        this.setData({
          loading: false,
          hasUserInfo: true,
          userInfo: response.data.userInfo
        });

        wx.showToast({
          title: '登录成功',
          icon: 'success'
        });

        setTimeout(() => {
          this.redirectToIndex();
        }, 1500);

      } else {
        this.setData({ loading: false });
        wx.showToast({
          title: (response && response.message) || '登录失败',
          icon: 'none'
        });
      }

    } catch (error) {
      console.error('微信登录失败:', error);
      this.setData({ loading: false });
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      });
    }
  },

  // 跳转到首页
  redirectToIndex() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  },

  // 切换协议同意状态
  onAgreementChange(e) {
    this.setData({
      agreementChecked: e.detail.value.length > 0
    });
  },

  // 显示协议
  onShowAgreement(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      showAgreement: true,
      agreementType: type
    });
  },

  // 关闭协议弹窗
  onCloseAgreement() {
    this.setData({
      showAgreement: false
    });
  },

  // 联系客服
  onContactService() {
    wx.makePhoneCall({
      phoneNumber: '400-123-4567',
      fail: (err) => {
        console.error('拨打电话失败:', err);
        wx.showToast({
          title: '拨打失败',
          icon: 'none'
        });
      }
    });
  },

  // 分享页面
  onShareAppMessage() {
    return {
      title: '恒兆公馆车位开盘',
      path: '/pages/login/login',
      imageUrl: '/images/share-cover.jpg'
    };
  }
});