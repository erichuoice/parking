// pages/index/index.js
const { API } = require('../../utils/api.js');
const { formatTime, getCountdown, formatCountdown } = require('../../utils/util.js');

Page({
  data: {
    openingTime: '2024-01-01 10:00:00',
    isOpening: false,
    openingStatus: '正在进行中',
    countdown: { hours: 0, minutes: 0, seconds: 0 },
    totalParking: 0,
    availableParking: 0,
    reservedParking: 0,
    notice: ''
  },

  onLoad() {
    console.log('首页加载');
    this.initPage();
  },

  onShow() {
    // 每次显示页面时刷新数据
    this.loadSystemInfo();
  },

  // 初始化页面
  async initPage() {
    await this.loadSystemInfo();
    this.startCountdown();
  },

  // 加载系统信息
  async loadSystemInfo() {
    try {
      const response = await API.system.getSettings();
      const settings = response.data || {};

      console.log('系统设置:', settings);

      this.setData({
        openingTime: settings.opening_time ? formatTime(settings.opening_time) : '2024-01-01 10:00:00',
        notice: settings.notice || '',
        totalParking: settings.total_parking || 500,
        availableParking: settings.available_parking || 480,
        reservedParking: settings.reserved_parking || 20
      });

    } catch (error) {
      console.error('加载系统信息失败:', error);
      // 使用默认值
      this.setData({
        totalParking: 500,
        availableParking: 480,
        reservedParking: 20
      });
    }
  },

  // 开始倒计时
  startCountdown() {
    const updateCountdown = () => {
      const now = new Date().getTime();
      const openingTime = new Date(this.data.openingTime).getTime();
      const diff = openingTime - now;

      if (diff <= 0) {
        // 已开盘或正在开盘
        this.setData({
          isOpening: true,
          openingStatus: now - openingTime < 2 * 60 * 60 * 1000 ? '正在进行中' : '已结束'
        });
        return;
      }

      // 计算倒计时
      const countdown = getCountdown(this.data.openingTime);
      this.setData({
        countdown: countdown,
        isOpening: false
      });

      // 继续倒计时
      setTimeout(updateCountdown, 1000);
    };

    updateCountdown();
  },

  // 跳转到车位选择
  goToParking() {
    if (!this.data.isOpening) {
      wx.showToast({
        title: '暂未开盘',
        icon: 'none'
      });
      return;
    }

    wx.switchTab({
      url: '/pages/parking/parking'
    });
  },

  // 跳转到选购结果
  goToPurchase() {
    wx.switchTab({
      url: '/pages/purchase/purchase'
    });
  },

  // 刷新数据
  async onRefresh() {
    await this.loadSystemInfo();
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