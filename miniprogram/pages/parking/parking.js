// pages/parking/parking.js
const app = getApp()
const { formatPrice, getParkingStatusText, getParkingStatusColor, getFloorName, debounce } = require('../../utils/util')
const { API } = require('../../utils/api')

Page({
  data: {
    currentFloorIndex: 0,
    currentFloorLabel: '全部楼层',
    currentStatusIndex: 0,
    currentStatusLabel: '全部状态',
    currentPriceRangeIndex: 0,
    currentPriceRangeLabel: '全部价格',
    currentAreaIndex: 0,
    currentAreaLabel: '全部面积',
    currentSortIndex: 0,
    currentSortLabel: '车位号',
    // 页面状态
    loading: true,
    refreshing: false,
    loadingMore: false,
    hasMore: true,
    
    // 车位数据
    parkings: [],
    filteredParkings: [],
    currentPage: 1,
    pageSize: 20,
    totalCount: 0,
    
    // 筛选条件
    filters: {
      floor: '',
      status: '',
      priceRange: '',
      area: '',
      sortBy: 'number' // number, price_asc, price_desc, area_asc, area_desc
    },
    
    // 筛选选项
    floorOptions: [],
    statusOptions: [
      { value: '', label: '全部状态' },
      { value: 'available', label: '可售' },
      { value: 'sold', label: '已售' },
      { value: 'reserved', label: '预定中' }
    ],
    priceRangeOptions: [
      { value: '', label: '全部价格' },
      { value: '0-100000', label: '10万以下' },
      { value: '100000-200000', label: '10-20万' },
      { value: '200000-300000', label: '20-30万' },
      { value: '300000-500000', label: '30-50万' },
      { value: '500000-999999999', label: '50万以上' }
    ],
    areaOptions: [
      { value: '', label: '全部面积' },
      { value: '0-15', label: '15㎡以下' },
      { value: '15-20', label: '15-20㎡' },
      { value: '20-25', label: '20-25㎡' },
      { value: '25-999', label: '25㎡以上' }
    ],
    sortOptions: [
      { value: 'number', label: '车位号' },
      { value: 'price_asc', label: '价格升序' },
      { value: 'price_desc', label: '价格降序' },
      { value: 'area_asc', label: '面积升序' },
      { value: 'area_desc', label: '面积降序' }
    ],
    
    // UI状态
    showFilters: false,
    viewMode: 'grid', // grid, list
    searchKeyword: '',
    
    // 选中的车位
    selectedParking: null,
    showParkingDetail: false,
    
    // 收藏状态
    favoriteIds: new Set(),
    
    // WebSocket连接状态
    wsConnected: false
  },

  onLoad(options) {
    console.log('Parking page loaded with options:', options)
    
    // 检查登录状态
    if (!app.globalData.isLoggedIn) {
      wx.redirectTo({
        url: '/pages/login/login'
      })
      return
    }
    
    // 初始化页面
    this.initPage()
    
    // 监听WebSocket事件
    this.setupWebSocketListeners()
  },

  onShow() {
    // 刷新收藏状态
    this.loadFavorites()
    
    // 检查WebSocket连接
    this.checkWebSocketConnection()
  },

  onHide() {
    // 清理定时器
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer)
      this.refreshTimer = null
    }
  },

  onUnload() {
    // 移除WebSocket监听
    if (typeof wx.$off === 'function') {
      wx.$off('parking_updated')
      wx.$off('purchase_updated')
      wx.$off('ws_connected')
      wx.$off('ws_disconnected')
    }
  },

  // 初始化页面
  async initPage() {
    try {
      this.setData({ loading: true })
      
      // 并行加载数据
      await Promise.all([
        this.loadParkings(),
        this.loadFloorOptions(),
        this.loadFavorites()
      ])
      
      // 初始化筛选器显示文本
      this.updateFilterLabels()
      
    } catch (error) {
      console.error('Failed to initialize parking page:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'error'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 加载车位数据
  async loadParkings(reset = true) {
    try {
      if (reset) {
        this.setData({
          currentPage: 1,
          parkings: [],
          hasMore: true
        })
      }
      
      const params = {
        page: this.data.currentPage,
        page_size: this.data.pageSize,
        ...this.data.filters
      }
      
      // 添加搜索关键词
      if (this.data.searchKeyword) {
        params.search = this.data.searchKeyword
      }
      
      const response = await API.parking.list(params)
      
      if (response.success) {
        const newParkings = response.data.parkings.map(parking => ({
          ...parking,
          status_text: getParkingStatusText(parking.status),
          status_color: getParkingStatusColor(parking.status),
          price_text: formatPrice(parking.price),
          floor_name: getFloorName(parking.floor)
        }))
        
        const parkings = reset ? newParkings : [...this.data.parkings, ...newParkings]
        
        this.setData({
          parkings,
          totalCount: response.data.total,
          hasMore: parkings.length < response.data.total
        })
        
        // 应用筛选
        this.applyFilters()
      }
    } catch (error) {
      console.error('Failed to load parkings:', error)
      wx.showToast({
        title: '加载车位失败',
        icon: 'error'
      })
    }
  },

  // 加载楼层选项
  async loadFloorOptions() {
    try {
      const response = await API.parking.getFloors()
      if (response.success) {
        const floorOptions = [
          { value: '', label: '全部楼层' },
          ...response.data.map(floor => ({
            value: floor.toString(),
            label: getFloorName(floor)
          }))
        ]
        this.setData({ floorOptions })
      }
    } catch (error) {
      console.error('Failed to load floor options:', error)
    }
  },

  // 加载收藏列表
  async loadFavorites() {
    try {
      const response = await API.favorite.list()
      if (response.success) {
        const favoriteIds = new Set(response.data.map(item => item.parking_id))
        this.setData({ favoriteIds })
      }
    } catch (error) {
      console.error('Failed to load favorites:', error)
    }
  },

  // 应用筛选条件
  applyFilters() {
    let filtered = [...this.data.parkings]
    const { filters } = this.data
    
    // 楼层筛选
    if (filters.floor) {
      filtered = filtered.filter(p => p.floor.toString() === filters.floor)
    }
    
    // 状态筛选
    if (filters.status) {
      filtered = filtered.filter(p => p.status === filters.status)
    }
    
    // 价格范围筛选
    if (filters.priceRange) {
      const [min, max] = filters.priceRange.split('-').map(Number)
      filtered = filtered.filter(p => p.price >= min && p.price <= max)
    }
    
    // 面积筛选
    if (filters.area) {
      const [min, max] = filters.area.split('-').map(Number)
      filtered = filtered.filter(p => p.area >= min && p.area <= max)
    }
    
    // 搜索关键词筛选
    if (this.data.searchKeyword) {
      const keyword = this.data.searchKeyword.toLowerCase()
      filtered = filtered.filter(p => 
        p.number.toLowerCase().includes(keyword) ||
        p.floor_name.toLowerCase().includes(keyword)
      )
    }
    
    // 排序
    this.sortParkings(filtered, filters.sortBy)
    
    this.setData({ filteredParkings: filtered })
  },

  // 排序车位
  sortParkings(parkings, sortBy) {
    switch (sortBy) {
      case 'price_asc':
        parkings.sort((a, b) => a.price - b.price)
        break
      case 'price_desc':
        parkings.sort((a, b) => b.price - a.price)
        break
      case 'area_asc':
        parkings.sort((a, b) => a.area - b.area)
        break
      case 'area_desc':
        parkings.sort((a, b) => b.area - a.area)
        break
      default: // number
        parkings.sort((a, b) => a.number.localeCompare(b.number, 'zh-CN', { numeric: true }))
    }
  },

  // 设置WebSocket监听
  setupWebSocketListeners() {
    if (typeof wx.$on === 'function') {
      // 车位更新
      wx.$on('parking_updated', (data) => {
        this.handleParkingUpdate(data)
      })
      
      // 认购更新
      wx.$on('purchase_updated', (data) => {
        this.handlePurchaseUpdate(data)
      })
      
      // WebSocket连接状态
      wx.$on('ws_connected', () => {
        this.setData({ wsConnected: true })
      })
      
      wx.$on('ws_disconnected', () => {
        this.setData({ wsConnected: false })
      })
    }
  },

  // 检查WebSocket连接
  checkWebSocketConnection() {
    this.setData({
      wsConnected: app.globalData.wsManager && app.globalData.wsManager.isConnected()
    })
  },

  // 处理车位更新
  handleParkingUpdate(data) {
    const { parkings } = this.data
    const index = parkings.findIndex(p => p.id === data.parking_id)
    
    if (index !== -1) {
      const updatedParking = {
        ...parkings[index],
        status: data.status,
        status_text: getParkingStatusText(data.status),
        status_color: getParkingStatusColor(data.status),
        updated_at: data.updated_at
      }
      
      parkings[index] = updatedParking
      this.setData({ parkings })
      this.applyFilters()
      
      // 如果当前显示的是更新的车位详情，也要更新
      if (this.data.selectedParking && this.data.selectedParking.id === data.parking_id) {
        this.setData({ selectedParking: updatedParking })
      }
    }
  },

  // 处理认购更新
  handlePurchaseUpdate(data) {
    // 刷新车位状态
    this.handleParkingUpdate({
      parking_id: data.parking_id,
      status: 'sold',
      updated_at: data.created_at
    })
  },

  // 搜索车位
  onSearchInput: debounce(function(e) {
    const keyword = e.detail.value.trim()
    this.setData({ searchKeyword: keyword })
    this.applyFilters()
  }, 300),

  // 清空搜索
  onClearSearch() {
    this.setData({ searchKeyword: '' })
    this.applyFilters()
  },

  // 显示/隐藏筛选面板
  onToggleFilters() {
    this.setData({ showFilters: !this.data.showFilters })
  },

  // 筛选条件改变
  onFilterChange(e) {
    const { type } = e.currentTarget.dataset
    const value = e.detail.value
    
    // 更新筛选条件
    this.setData({
      [`filters.${type}`]: value
    })
    
    // 更新显示文本
    this.updateFilterLabels()
    
    this.applyFilters()
  },

  // 更新筛选器显示文本
  updateFilterLabels() {
    const { filters, floorOptions, statusOptions, priceRangeOptions, areaOptions, sortOptions } = this.data
    
    // 更新楼层显示文本和索引
    const floorIndex = floorOptions.findIndex(item => item.value === filters.floor)
    const currentFloorLabel = floorIndex >= 0 ? floorOptions[floorIndex].label : '全部楼层'
    const currentFloorIndex = floorIndex >= 0 ? floorIndex : 0
    
    // 更新状态显示文本和索引
    const statusIndex = statusOptions.findIndex(item => item.value === filters.status)
    const currentStatusLabel = statusIndex >= 0 ? statusOptions[statusIndex].label : '全部状态'
    const currentStatusIndex = statusIndex >= 0 ? statusIndex : 0
    
    // 更新价格显示文本和索引
    const priceRangeIndex = priceRangeOptions.findIndex(item => item.value === filters.priceRange)
    const currentPriceRangeLabel = priceRangeIndex >= 0 ? priceRangeOptions[priceRangeIndex].label : '全部价格'
    const currentPriceRangeIndex = priceRangeIndex >= 0 ? priceRangeIndex : 0
    
    // 更新面积显示文本和索引
    const areaIndex = areaOptions.findIndex(item => item.value === filters.area)
    const currentAreaLabel = areaIndex >= 0 ? areaOptions[areaIndex].label : '全部面积'
    const currentAreaIndex = areaIndex >= 0 ? areaIndex : 0
    
    // 更新排序显示文本和索引
    const sortIndex = sortOptions.findIndex(item => item.value === filters.sortBy)
    const currentSortLabel = sortIndex >= 0 ? sortOptions[sortIndex].label : '车位号'
    const currentSortIndex = sortIndex >= 0 ? sortIndex : 0
    
    this.setData({
      currentFloorLabel,
      currentFloorIndex,
      currentStatusLabel,
      currentStatusIndex,
      currentPriceRangeLabel,
      currentPriceRangeIndex,
      currentAreaLabel,
      currentAreaIndex,
      currentSortLabel,
      currentSortIndex
    })
  },

  // 重置筛选条件
  onResetFilters() {
    this.setData({
      filters: {
        floor: '',
        status: '',
        priceRange: '',
        area: '',
        sortBy: 'number'
      },
      searchKeyword: ''
    })
    this.applyFilters()
  },

  // 切换视图模式
  onToggleViewMode() {
    const viewMode = this.data.viewMode === 'grid' ? 'list' : 'grid'
    this.setData({ viewMode })
  },

  // 查看车位详情
  onViewParking(e) {
    const { id } = e.currentTarget.dataset
    const parking = this.data.filteredParkings.find(p => p.id === id)
    
    if (parking) {
      this.setData({
        selectedParking: parking,
        showParkingDetail: true
      })
    }
  },

  // 关闭车位详情
  onCloseParkingDetail() {
    this.setData({
      selectedParking: null,
      showParkingDetail: false
    })
  },

  // 收藏/取消收藏车位
  async onToggleFavorite(e) {
    const { id } = e.currentTarget.dataset
    const isFavorited = this.data.favoriteIds.has(id)
    
    try {
      if (isFavorited) {
        await API.favorite.remove(id)
        this.data.favoriteIds.delete(id)
        wx.showToast({
          title: '已取消收藏',
          icon: 'success'
        })
      } else {
        await API.favorite.add(id)
        this.data.favoriteIds.add(id)
        wx.showToast({
          title: '收藏成功',
          icon: 'success'
        })
      }
      
      this.setData({ favoriteIds: this.data.favoriteIds })
      
    } catch (error) {
      console.error('Failed to toggle favorite:', error)
      wx.showToast({
        title: isFavorited ? '取消收藏失败' : '收藏失败',
        icon: 'error'
      })
    }
  },

  // 认购车位
  async onPurchaseParking(e) {
    const { id } = e.currentTarget.dataset
    const parking = this.data.filteredParkings.find(p => p.id === id)
    
    if (!parking) return
    
    if (parking.status !== 'available') {
      wx.showToast({
        title: '该车位不可认购',
        icon: 'error'
      })
      return
    }
    
    // 确认认购
    const result = await wx.showModal({
      title: '确认认购',
      content: `确定要认购车位 ${parking.number} 吗？\n价格：${parking.price_text}`,
      confirmText: '确认认购',
      cancelText: '取消'
    })
    
    if (!result.confirm) return
    
    try {
      wx.showLoading({ title: '认购中...' })
      
      const response = await API.purchase.create({
        parking_id: id
      })
      
      if (response.success) {
        wx.hideLoading()
        wx.showToast({
          title: '认购成功',
          icon: 'success'
        })
        
        // 关闭详情弹窗
        this.onCloseParkingDetail()
        
        // 跳转到认购页面
        setTimeout(() => {
          wx.switchTab({
            url: '/pages/purchase/purchase'
          })
        }, 1500)
        
      } else {
        wx.hideLoading()
        wx.showToast({
          title: response.message || '认购失败',
          icon: 'error'
        })
      }
      
    } catch (error) {
      wx.hideLoading()
      console.error('Failed to purchase parking:', error)
      wx.showToast({
        title: '认购失败',
        icon: 'error'
      })
    }
  },

  // 下拉刷新
  async onPullDownRefresh() {
    this.setData({ refreshing: true })
    
    try {
      await Promise.all([
        this.loadParkings(true),
        this.loadFavorites()
      ])
    } catch (error) {
      console.error('Failed to refresh:', error)
    } finally {
      this.setData({ refreshing: false })
      wx.stopPullDownRefresh()
    }
  },

  // 上拉加载更多
  async onReachBottom() {
    if (!this.data.hasMore || this.data.loadingMore) return
    
    this.setData({ 
      loadingMore: true,
      currentPage: this.data.currentPage + 1
    })
    
    try {
      await this.loadParkings(false)
    } catch (error) {
      console.error('Failed to load more:', error)
    } finally {
      this.setData({ loadingMore: false })
    }
  },

  // 页面分享
  onShareAppMessage() {
    return {
      title: '恒兆公馆车位选购',
      path: '/pages/parking/parking',
      imageUrl: '/images/share-parking.jpg'
    }
  },

  onShareTimeline() {
    return {
      title: '恒兆公馆车位选购',
      imageUrl: '/images/share-parking.jpg'
    }
  }
})