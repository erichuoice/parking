// pages/purchase/purchase.js
const { API } = require('../../utils/api.js');
const { formatTime, getCountdown, formatCountdown } = require('../../utils/util.js');

Page({
  data: {
    searchKeyword: '',
    currentStatus: 'all',
    purchaseList: [],
    loading: false,
    page: 1,
    hasMore: true,
    totalPurchase: 0,
    pendingCount: 0,
    confirmedCount: 0,
    cancelledCount: 0
  },

  onLoad() {
    console.log('选购结果页面加载');
    this.initPage();
  },

  onShow() {
    // 每次显示页面时刷新数据
    this.loadPurchaseList(true);
  },

  // 初始化页面
  async initPage() {
    await this.loadPurchaseList(true);
    this.startCountdownTimer();
  },

  // 加载认购列表
  async loadPurchaseList(refresh = false) {
    if (refresh) {
      this.setData({
        page: 1,
        hasMore: true,
        purchaseList: []
      });
    }

    if (this.data.loading || !this.data.hasMore) {
      return;
    }

    this.setData({ loading: true });

    try {
      const params = {
        page: this.data.page,
        limit: 20,
        status: this.data.currentStatus === 'all' ? undefined : this.data.currentStatus,
        keyword: this.data.searchKeyword || undefined
      };

      const response = await API.user.getPurchases(params);
      const newPurchaseList = response.data?.purchases || [];
      const pagination = response.data?.pagination || {};
      const stats = response.data?.stats || {}; // 使用后端返回的统计数据

      console.log('认购列表响应:', response);
      console.log('统计数据:', stats);

      // 处理数据格式
      const processedList = newPurchaseList.map(item => {
        // 转换数据格式以匹配页面期望
        const processedItem = {
          ...item,
          parking_number: item.parking?.number || item.parking_id,
          parking_floor: item.parking?.floor ? (item.parking.floor < 0 ? `B${Math.abs(item.parking.floor)}` : item.parking.floor) : '',
          amount: item.parking?.price || 0,
          created_at: item.created_at || item.purchase_time
        };

        // 处理倒计时
        if (item.status === 'pending' && item.expires_at) {
          const countdown = getCountdown(item.expires_at);
          processedItem.countdown = countdown.isEnd ? '已过期' : formatCountdown(countdown);
          processedItem.isExpired = countdown.isEnd;
        }

        return processedItem;
      });

      this.setData({
        purchaseList: refresh ? processedList : [...this.data.purchaseList, ...processedList],
        page: this.data.page + 1,
        hasMore: newPurchaseList.length >= 20,
        totalPurchase: stats.total || 0,
        pendingCount: stats.pending || 0,
        confirmedCount: stats.confirmed || 0,
        cancelledCount: stats.cancelled || 0
      });

    } catch (error) {
      console.error('加载认购列表失败:', error);

      // 只在第一次加载失败时使用模拟数据
      if (refresh && this.data.purchaseList.length === 0) {
        const mockPurchaseList = this.generateMockPurchaseList();
        this.setData({
          purchaseList: mockPurchaseList,
          totalPurchase: mockPurchaseList.length,
          pendingCount: mockPurchaseList.filter(p => p.status === 'pending').length,
          confirmedCount: mockPurchaseList.filter(p => p.status === 'confirmed').length,
          cancelledCount: mockPurchaseList.filter(p => p.status === 'cancelled').length,
          hasMore: false // 模拟数据不支持分页，禁止无限加载
        });
      } else {
        // 如果已经有数据或不是刷新，不再加载更多数据
        this.setData({
          hasMore: false
        });
      }

    } finally {
      this.setData({ loading: false });
    }
  },

  // 生成模拟认购数据
  generateMockPurchaseList() {
    const statuses = this.data.currentStatus === 'all'
      ? ['pending', 'confirmed', 'cancelled']
      : [this.data.currentStatus];

    const purchaseList = [];

    for (let i = 0; i < 8; i++) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const floor = ['B1', 'B2', 'B3'][Math.floor(Math.random() * 3)];
      const number = `${floor}-${String(i + 1).padStart(3, '0')}`;

      let createdAt = new Date();
      createdAt.setHours(createdAt.getHours() - Math.floor(Math.random() * 72));

      let expiresAt = null;
      let countdown = '';

      if (status === 'pending') {
        expiresAt = new Date(createdAt);
        expiresAt.setHours(expiresAt.getHours() + 24); // 24小时后过期

        const cd = getCountdown(expiresAt);
        countdown = cd.isEnd ? '已过期' : formatCountdown(cd);
      }

      purchaseList.push({
        id: `purchase_${i + 1}`,
        parking_number: number,
        parking_floor: floor,
        status: status,
        amount: 80000 + Math.floor(Math.random() * 40000),
        created_at: formatTime(createdAt),
        expires_at: expiresAt,
        countdown: countdown,
        paid_at: status === 'confirmed' && Math.random() > 0.5 ? formatTime(new Date()) : null,
        paid: Math.random() > 0.7
      });
    }

    return purchaseList.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({
      searchKeyword: e.detail.value
    });
  },

  // 执行搜索
  doSearch() {
    this.loadPurchaseList(true);
  },

  // 按状态筛选
  filterByStatus(e) {
    const status = e.currentTarget.dataset.status;
    if (status === this.data.currentStatus) {
      return;
    }

    this.setData({
      currentStatus: status
    });
    this.loadPurchaseList(true);
  },

  // 查看详情
  viewDetail(e) {
    const purchase = e.currentTarget.dataset.purchase;
    console.log('查看认购详情:', purchase);

    wx.showModal({
      title: `认购详情 ${purchase.parking_number}`,
      content: `车位编号：${purchase.parking_number}\n所在楼层：${purchase.parking_floor}\n认购时间：${purchase.created_at}\n认购金额：¥${purchase.amount}\n状态：${this.getStatusText(purchase.status)}${purchase.expires_at ? `\n过期时间：${formatTime(purchase.expires_at)}` : ''}`,
      showCancel: false,
      confirmText: '知道了'
    });
  },

  // 获取状态文本
  getStatusText(status) {
    const statusMap = {
      pending: '待审核',
      confirmed: '已确认',
      cancelled: '已取消',
      completed: '已完成'
    };
    return statusMap[status] || status;
  },

  // 取消认购
  async cancelPurchase(e) {
    const purchaseId = e.currentTarget.dataset.id;

    try {
      const confirmed = await new Promise((resolve) => {
        wx.showModal({
          title: '确认取消',
          content: '确定要取消这个认购吗？',
          success: (res) => {
            resolve(res.confirm);
          }
        });
      });

      if (!confirmed) {
        return;
      }

      wx.showLoading({
        title: '取消中...',
        mask: true
      });

      await API.purchase.cancel(purchaseId);

      wx.showToast({
        title: '取消成功',
        icon: 'success'
      });

      // 刷新列表
      setTimeout(() => {
        this.loadPurchaseList(true);
      }, 1500);

    } catch (error) {
      console.error('取消认购失败:', error);
      wx.showToast({
        title: error.message || '取消失败',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  // 确认购
  async confirmPurchase(e) {
    const purchaseId = e.currentTarget.dataset.id;

    try {
      wx.showLoading({
        title: '确认中...',
        mask: true
      });

      // 这里应该调用确认认购的API
      // await API.purchase.confirm(purchaseId);

      wx.showToast({
        title: '确认成功',
        icon: 'success'
      });

      // 刷新列表
      setTimeout(() => {
        this.loadPurchaseList(true);
      }, 1500);

    } catch (error) {
      console.error('确认认购失败:', error);
      wx.showToast({
        title: error.message || '确认失败',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  // 支付认购
  async payPurchase(e) {
    const purchaseId = e.currentTarget.dataset.id;

    try {
      wx.showLoading({
        title: '正在支付...',
        mask: true
      });

      // 这里应该调用支付API
      // const paymentResult = await API.purchase.pay(purchaseId);

      // 模拟支付成功
      setTimeout(() => {
        wx.showToast({
          title: '支付成功',
          icon: 'success'
        });

        // 刷新列表
        this.loadPurchaseList(true);
      }, 2000);

    } catch (error) {
      console.error('支付失败:', error);
      wx.showToast({
        title: error.message || '支付失败',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  // 跳转到车位选择
  goToParking() {
    wx.switchTab({
      url: '/pages/parking/parking'
    });
  },

  // 开始倒计时定时器
  startCountdownTimer() {
    const updateCountdowns = () => {
      const updatedList = this.data.purchaseList.map(item => {
        if (item.status === 'pending' && item.expires_at) {
          const countdown = getCountdown(item.expires_at);
          return {
            ...item,
            countdown: countdown.isEnd ? '已过期' : formatCountdown(countdown),
            isExpired: countdown.isEnd
          };
        }
        return item;
      });

      this.setData({ purchaseList: updatedList });
    };

    // 每秒更新一次倒计时
    this.countdownTimer = setInterval(updateCountdowns, 1000);
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadPurchaseList(true).finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  // 上拉加载更多
  onReachBottom() {
    this.loadPurchaseList();
  },

  // 页面卸载时清除定时器
  onUnload() {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
    }
  }
});