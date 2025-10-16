// pages/parking/parking.js
const { API } = require('../../utils/api.js');

Page({
  data: {
    currentFloor: 'all',
    currentType: 'all',
    floors: [],
    parkingList: [],
    loading: false,
    page: 1,
    hasMore: true,
    availableCount: 0,
    reservedCount: 0,
    soldCount: 0,
    showParkingModal: false,
    selectedParking: null
  },

  onLoad() {
    console.log('车位选择页面加载');
    this.initPage();
  },

  onShow() {
    // 每次显示页面时刷新数据
    this.loadParkingList(true);
  },

  // 初始化页面
  async initPage() {
    await this.loadFloors();
    await this.loadParkingStats();
    await this.loadParkingList(true);
  },

  // 加载楼层信息
  async loadFloors() {
    try {
      const response = await API.parking.getFloors();
      const floors = response.data || [];

      // 为楼层选择器准备数据
      const floorTabs = [
        { floor: 'all', name: '全部', count: 0 }
      ];

      floors.forEach(floor => {
        floorTabs.push({
          floor: floor.floor.toString(),
          name: floor.name,
          available: floor.available,
          total: floor.total
        });
      });

      this.setData({
        floors: floorTabs
      });

    } catch (error) {
      console.error('加载楼层信息失败:', error);
      // 使用默认数据
      this.setData({
        floors: [
          { floor: 'all', name: '全部', count: 0 },
          { floor: '-1', name: 'B1层', available: 45, total: 100 },
          { floor: '-2', name: 'B2层', available: 38, total: 100 },
          { floor: '-3', name: 'B3层', available: 52, total: 100 }
        ]
      });
    }
  },

  // 加载统计数据
  async loadParkingStats() {
    try {
      const response = await API.parking.getStats();
      const stats = response.data || {};

      this.setData({
        availableCount: stats.available || 0,
        reservedCount: stats.reserved || 0,
        soldCount: stats.sold || 0
      });

    } catch (error) {
      console.error('加载统计数据失败:', error);
      // 使用默认数据
      this.setData({
        availableCount: 0,
        reservedCount: 0,
        soldCount: 0
      });
    }
  },

  // 加载车位列表
  async loadParkingList(refresh = false) {
    if (refresh) {
      this.setData({
        page: 1,
        hasMore: true,
        parkingList: []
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
        floor: this.data.currentFloor === 'all' ? undefined : this.data.currentFloor,
        type: this.data.currentType === 'all' ? undefined : this.data.currentType
      };

      const response = await API.parking.getList(params);

      console.log('车位列表响应:', response);

      if (response.success && response.data) {
        // 使用后端真实数据
        const newParkingList = response.data.parkings || [];
        const pagination = response.data.pagination || {};

        this.setData({
          parkingList: refresh ? newParkingList : [...this.data.parkingList, ...newParkingList],
          page: this.data.page + 1,
          hasMore: pagination.has_next !== false && newParkingList.length >= params.limit
        });
      } else {
        // 如果后端失败，使用模拟数据
        console.warn('后端数据获取失败，使用模拟数据');
        const mockParkingList = this.generateMockParkingList();

        this.setData({
          parkingList: refresh ? mockParkingList : [...this.data.parkingList, ...mockParkingList],
          page: this.data.page + 1,
          hasMore: mockParkingList.length >= params.limit
        });
      }

    } catch (error) {
      console.error('加载车位列表失败:', error);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });

      // 使用模拟数据
      const mockParkingList = this.generateMockParkingList();

      this.setData({
        parkingList: refresh ? mockParkingList : [...this.data.parkingList, ...mockParkingList],
        page: this.data.page + 1,
        hasMore: mockParkingList.length >= 20
      });

    } finally {
      this.setData({ loading: false });
    }
  },

  // 计算统计数据
  calculateStats(parkingList) {
    return {
      available: parkingList.filter(p => p.status === 'available').length,
      reserved: parkingList.filter(p => p.status === 'reserved').length,
      sold: parkingList.filter(p => p.status === 'sold').length
    };
  },

  // 生成模拟车位数据
  generateMockParkingList() {
    const floors = this.data.currentFloor === 'all' ? ['B1', 'B2', 'B3'] : [this.data.currentFloor];
    const types = this.data.currentType === 'all' ? ['standard', 'large'] : [this.data.currentType];
    const statuses = ['available', 'reserved', 'sold'];

    const parkingList = [];
    const limit = 20;
    const page = this.data.page;
    const startIndex = (page - 1) * limit;

    for (let i = 0; i < limit; i++) {
      const floor = floors[Math.floor(Math.random() * floors.length)];
      const type = types[Math.floor(Math.random() * types.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const parkingNumber = startIndex + i + 1;

      // 确保每层有100个车位
      if (parkingNumber <= 300) { // B1, B2, B3 各100个
        parkingList.push({
          id: `${floor}-${String(parkingNumber).padStart(3, '0')}`,
          number: `${floor}-${String(parkingNumber).padStart(3, '0')}`,
          floor: floor,
          type: type,
          area: type === 'standard' ? 12.5 : 25,
          price: type === 'standard' ? 80000 + Math.floor(Math.random() * 20000) : 120000 + Math.floor(Math.random() * 30000),
          status: status,
          isFavorite: Math.random() > 0.8
        });
      }
    }

    return parkingList.sort((a, b) => a.number.localeCompare(b.number));
  },

  // 选择楼层
  selectFloor(e) {
    const floor = e.currentTarget.dataset.floor;
    if (floor === this.data.currentFloor) {
      return;
    }

    this.setData({
      currentFloor: floor
    });
    this.loadParkingList(true);
  },

  // 选择类型
  selectType(e) {
    const type = e.currentTarget.dataset.type;
    if (type === this.data.currentType) {
      return;
    }

    this.setData({
      currentType: type
    });
    this.loadParkingList(true);
  },

  // 选择车位
  selectParking(e) {
    const parking = e.currentTarget.dataset.parking;
    console.log('选择车位:', parking);

    // 显示自定义弹窗
    this.setData({
      showParkingModal: true,
      selectedParking: parking
    });
  },

  // 隐藏车位弹窗
  hideParkingModal() {
    this.setData({
      showParkingModal: false,
      selectedParking: null
    });
  },

  // 阻止事件冒泡
  stopPropagation() {
    // 空方法，仅用于阻止事件冒泡
  },

  // 确认购（从弹窗）
  confirmPurchase() {
    const selectedParking = this.data.selectedParking;

    if (!selectedParking) {
      console.error('没有选中的车位');
      wx.showToast({
        title: '请选择车位',
        icon: 'none'
      });
      return;
    }

    if (selectedParking.status !== 'available') {
      wx.showToast({
        title: '车位不可认购',
        icon: 'none'
      });
      return;
    }

    this.hideParkingModal();
    this.purchaseParking({
      currentTarget: {
        dataset: { parking: selectedParking }
      }
    });
  },

  // 切换收藏状态
  async toggleFavorite(e) {
    const parking = e.currentTarget.dataset.parking;

    try {
      if (parking.isFavorite) {
        await API.favorite.remove(parking.id);
        wx.showToast({
          title: '取消收藏',
          icon: 'success'
        });
      } else {
        await API.favorite.add(parking.id);
        wx.showToast({
          title: '收藏成功',
          icon: 'success'
        });
      }

      // 更新本地状态
      const parkingList = this.data.parkingList.map(item => {
        if (item.id === parking.id) {
          return { ...item, isFavorite: !item.isFavorite };
        }
        return item;
      });

      this.setData({ parkingList });

    } catch (error) {
      console.error('收藏操作失败:', error);
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      });
    }
  },

  // 认购车位
  async purchaseParking(e) {
    const parking = e.currentTarget.dataset.parking;

    // 检查车位数据是否有效
    if (!parking || !parking.id || !parking.number) {
      console.error('车位数据无效:', parking);
      wx.showToast({
        title: '车位数据错误',
        icon: 'none'
      });
      return;
    }

    // 检查登录状态
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.showModal({
        title: '请先登录',
        content: '认购车位需要先登录账号',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.reLaunch({
              url: '/pages/login/login'
            });
          }
        }
      });
      return;
    }

    try {
      // 确认购
      const confirmed = await new Promise((resolve) => {
        wx.showModal({
          title: '确认认购',
          content: `确定要认购车位 ${parking.number} 吗？\n认购金额：¥${parking.price}`,
          success: (res) => {
            resolve(res.confirm);
          }
        });
      });

      if (!confirmed) {
        return;
      }

      // 发起认购请求
      wx.showLoading({
        title: '提交中...',
        mask: true
      });

      const response = await API.purchase.submit({
        parking_id: parking.id,
        price: parking.price,
        confirm: true
      }, {
        showError: false // 400错误由我们自己处理
      });

      console.log('认购成功:', response);

      wx.showToast({
        title: '认购成功',
        icon: 'success'
      });

      // 刷新所有数据
      setTimeout(() => {
        this.loadParkingList(true);
        this.loadParkingStats();
        this.loadFloors();
      }, 1500);

    } catch (error) {
      console.error('认购失败:', error);

      // 特殊处理已认购其他车位的错误
      if (error.message && (error.message.includes('已认购其他车位') || error.message.includes('已经认购了其他车位'))) {
        const existingPurchase = error.data?.existing_purchase;
        let content = '您已经认购了其他车位，每人只能认购一个车位。';

        if (existingPurchase && existingPurchase.parking) {
          const parking = existingPurchase.parking;
          content = `您已经认购了车位 ${parking.number}（${parking.floor < 0 ? 'B' + Math.abs(parking.floor) : parking.floor}层），认购金额：¥${parking.price}。每人只能认购一个车位。`;
        }

        content += '您可以在"选购结果"页面查看或取消现有认购。';

        wx.showModal({
          title: '认购失败',
          content: content,
          showCancel: true,
          cancelText: '知道了',
          confirmText: '查看认购',
          success: (res) => {
            if (res.confirm) {
              wx.switchTab({
                url: '/pages/purchase/purchase'
              });
            }
          }
        });
      } else {
        // 对于其他错误，显示具体错误信息
        wx.showToast({
          title: error.message || '认购失败',
          icon: 'none',
          duration: 2000
        });
      }
    } finally {
      wx.hideLoading();
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadParkingList(true).finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  // 上拉加载更多
  onReachBottom() {
    this.loadParkingList();
  }
});