// pages/favorites/favorites.js
const { API, WebSocketManager } = require('../../utils/api.js');

Page({
  data: {
    loading: true,
    refreshing: false,
    loadingMore: false,
    hasMore: true,
    favorites: [],
    total: 0,
    page: 1,
    pageSize: 20,
    wsConnected: false,
    showDetail: false,
    selectedParking: null,
    searchKeyword: '',
    sortBy: 'created_at',
    sortOrder: 'desc',
    showSearch: false,
    showSort: false
  },

  onLoad(options) {
    this.checkLoginStatus();
    this.loadFavorites();
    this.initWebSocket();
  },

  onShow() {
    // 从其他页面返回时刷新数据
    if (!this.data.loading) {
      this.refreshData();
    }
  },

  onUnload() {
    // 页面卸载时清理WebSocket监听
    if (this.wsManager) {
      this.wsManager.off('favorite_update');
      this.wsManager.off('parking_update');
      this.wsManager.off('connection_status');
    }
  },

  // 检查登录状态
  checkLoginStatus() {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.showModal({
        title: '提示',
        content: '请先登录',
        showCancel: false,
        success: () => {
          wx.redirectTo({
            url: '/pages/login/login'
          });
        }
      });
      return false;
    }
    return true;
  },

  // 初始化WebSocket
  initWebSocket() {
    this.wsManager = WebSocketManager.getInstance();
    
    // 监听连接状态
    this.wsManager.on('connection_status', (connected) => {
      this.setData({ wsConnected: connected });
    });
    
    // 监听收藏更新
    this.wsManager.on('favorite_update', (data) => {
      this.handleFavoriteUpdate(data);
    });
    
    // 监听车位更新
    this.wsManager.on('parking_update', (data) => {
      this.handleParkingUpdate(data);
    });
    
    // 获取当前连接状态
    this.setData({ wsConnected: this.wsManager.isConnected() });
  },

  // 处理收藏更新
  handleFavoriteUpdate(data) {
    const { favorites } = this.data;
    const { action, favorite } = data;
    
    if (action === 'add') {
      // 添加收藏
      const exists = favorites.find(item => item.parking_id === favorite.parking_id);
      if (!exists) {
        favorites.unshift(favorite);
        this.setData({ 
          favorites,
          total: this.data.total + 1
        });
      }
    } else if (action === 'remove') {
      // 移除收藏
      const index = favorites.findIndex(item => item.id === favorite.id);
      if (index !== -1) {
        favorites.splice(index, 1);
        this.setData({ 
          favorites,
          total: this.data.total - 1
        });
      }
    }
  },

  // 处理车位更新
  handleParkingUpdate(data) {
    const { favorites } = this.data;
    const { parking } = data;
    
    // 更新收藏列表中的车位信息
    const updatedFavorites = favorites.map(favorite => {
      if (favorite.parking_id === parking.id) {
        return {
          ...favorite,
          parking: {
            ...favorite.parking,
            ...parking
          }
        };
      }
      return favorite;
    });
    
    this.setData({ favorites: updatedFavorites });
  },

  // 加载收藏列表
  async loadFavorites(reset = false) {
    if (!this.checkLoginStatus()) return;
    
    try {
      if (reset) {
        this.setData({ 
          page: 1, 
          hasMore: true,
          loading: true
        });
      }
      
      const params = {
        page: reset ? 1 : this.data.page,
        page_size: this.data.pageSize,
        search: this.data.searchKeyword,
        sort_by: this.data.sortBy,
        sort_order: this.data.sortOrder
      };
      
      const response = await API.favorite.list(params);
      
      if (response.code === 200) {
        const { data, total, has_more } = response.data;
        
        this.setData({
          favorites: reset ? data : [...this.data.favorites, ...data],
          total,
          hasMore: has_more,
          page: reset ? 2 : this.data.page + 1
        });
      } else {
        wx.showToast({
          title: response.message || '加载失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('加载收藏列表失败:', error);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    } finally {
      this.setData({ 
        loading: false,
        refreshing: false,
        loadingMore: false
      });
    }
  },

  // 刷新数据
  refreshData() {
    this.loadFavorites(true);
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.setData({ refreshing: true });
    this.refreshData();
    wx.stopPullDownRefresh();
  },

  // 上拉加载更多
  onReachBottom() {
    if (this.data.hasMore && !this.data.loadingMore) {
      this.setData({ loadingMore: true });
      this.loadFavorites();
    }
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value });
  },

  // 搜索确认
  onSearchConfirm() {
    this.refreshData();
    this.setData({ showSearch: false });
  },

  // 清空搜索
  onClearSearch() {
    this.setData({ searchKeyword: '' });
    this.refreshData();
  },

  // 显示搜索
  onShowSearch() {
    this.setData({ showSearch: true });
  },

  // 隐藏搜索
  onHideSearch() {
    this.setData({ showSearch: false });
  },

  // 显示排序
  onShowSort() {
    this.setData({ showSort: true });
  },

  // 隐藏排序
  onHideSort() {
    this.setData({ showSort: false });
  },

  // 选择排序
  onSelectSort(e) {
    const { sort, order } = e.currentTarget.dataset;
    this.setData({ 
      sortBy: sort,
      sortOrder: order,
      showSort: false
    });
    this.refreshData();
  },

  // 取消收藏
  async onRemoveFavorite(e) {
    const { id, parkingId } = e.currentTarget.dataset;
    
    try {
      wx.showModal({
        title: '确认取消',
        content: '确定要取消收藏这个车位吗？',
        success: async (res) => {
          if (res.confirm) {
            wx.showLoading({ title: '处理中...' });
            
            const response = await API.favorite.remove(parkingId);
            
            if (response.code === 200) {
              wx.showToast({
                title: '取消收藏成功',
                icon: 'success'
              });
              
              // 从列表中移除
              const favorites = this.data.favorites.filter(item => item.id !== id);
              this.setData({ 
                favorites,
                total: this.data.total - 1
              });
            } else {
              wx.showToast({
                title: response.message || '操作失败',
                icon: 'none'
              });
            }
          }
        }
      });
    } catch (error) {
      console.error('取消收藏失败:', error);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  // 查看车位详情
  onShowDetail(e) {
    const { parking } = e.currentTarget.dataset;
    this.setData({ 
      selectedParking: parking,
      showDetail: true 
    });
  },

  // 关闭详情
  onCloseDetail() {
    this.setData({ 
      showDetail: false,
      selectedParking: null 
    });
  },

  // 认购车位
  async onPurchaseParking() {
    const { selectedParking } = this.data;
    if (!selectedParking) return;
    
    // 检查车位状态
    if (selectedParking.status !== 'available') {
      wx.showToast({
        title: '该车位不可认购',
        icon: 'none'
      });
      return;
    }
    
    try {
      wx.showModal({
        title: '确认认购',
        content: `确定要认购车位 ${selectedParking.number} 吗？`,
        success: async (res) => {
          if (res.confirm) {
            wx.showLoading({ title: '处理中...' });
            
            const response = await API.purchase.create({
              parking_id: selectedParking.id
            });
            
            if (response.code === 200) {
              wx.showToast({
                title: '认购成功',
                icon: 'success'
              });
              
              this.onCloseDetail();
              
              // 跳转到认购页面
              setTimeout(() => {
                wx.navigateTo({
                  url: '/pages/purchase/purchase'
                });
              }, 1500);
            } else {
              wx.showToast({
                title: response.message || '认购失败',
                icon: 'none'
              });
            }
          }
        }
      });
    } catch (error) {
      console.error('认购失败:', error);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  // 跳转到车位详情页
  onGoToParkingDetail() {
    const { selectedParking } = this.data;
    if (selectedParking) {
      wx.navigateTo({
        url: `/pages/parking-detail/parking-detail?id=${selectedParking.id}`
      });
    }
  },

  // 联系客服
  onContactService() {
    wx.makePhoneCall({
      phoneNumber: '400-123-4567',
      fail: () => {
        wx.showToast({
          title: '拨号失败',
          icon: 'none'
        });
      }
    });
  },

  // 页面分享
  onShareAppMessage() {
    return {
      title: '我的收藏车位 - 恒兆公馆',
      path: '/pages/favorites/favorites',
      imageUrl: '/images/share-favorites.jpg'
    };
  },

  onShareTimeline() {
    return {
      title: '我的收藏车位 - 恒兆公馆',
      imageUrl: '/images/share-favorites.jpg'
    };
  },

  // 工具函数
  formatTime(timestamp) {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) {
      return '刚刚';
    } else if (diff < 3600000) {
      return `${Math.floor(diff / 60000)}分钟前`;
    } else if (diff < 86400000) {
      return `${Math.floor(diff / 3600000)}小时前`;
    } else {
      return `${date.getMonth() + 1}月${date.getDate()}日`;
    }
  },

  formatPrice(price) {
    if (!price) return '0';
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  },

  getStatusText(status) {
    const statusMap = {
      'available': '可售',
      'reserved': '已预订',
      'sold': '已售',
      'locked': '锁定中'
    };
    return statusMap[status] || '未知';
  },

  getStatusColor(status) {
    const colorMap = {
      'available': '#52c41a',
      'reserved': '#faad14',
      'sold': '#ff4d4f',
      'locked': '#722ed1'
    };
    return colorMap[status] || '#d9d9d9';
  }
});