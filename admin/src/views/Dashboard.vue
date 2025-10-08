<template>
  <div class="dashboard">
    <!-- 统计卡片 -->
    <div class="stats-grid">
      <el-card class="stat-card" shadow="hover">
        <div class="stat-content">
          <div class="stat-info">
            <h3>{{ stats.totalUsers }}</h3>
            <p>总用户数</p>
            <span class="stat-change positive">+{{ stats.userGrowth }}%</span>
          </div>
          <div class="stat-icon users">
            <el-icon><UserFilled /></el-icon>
          </div>
        </div>
      </el-card>
      
      <el-card class="stat-card" shadow="hover">
        <div class="stat-content">
          <div class="stat-info">
            <h3>{{ stats.totalParkings }}</h3>
            <p>总车位数</p>
            <span class="stat-change neutral">{{ stats.availableParkings }} 可售</span>
          </div>
          <div class="stat-icon parkings">
            <el-icon><OfficeBuilding /></el-icon>
          </div>
        </div>
      </el-card>
      
      <el-card class="stat-card" shadow="hover">
        <div class="stat-content">
          <div class="stat-info">
            <h3>{{ formatCurrency(stats.totalSales) }}</h3>
            <p>总销售额</p>
            <span class="stat-change positive">+{{ stats.salesGrowth }}%</span>
          </div>
          <div class="stat-icon sales">
            <el-icon><Money /></el-icon>
          </div>
        </div>
      </el-card>
      
      <el-card class="stat-card" shadow="hover">
        <div class="stat-content">
          <div class="stat-info">
            <h3>{{ stats.todayVisits }}</h3>
            <p>今日访问</p>
            <span class="stat-change positive">+{{ stats.visitGrowth }}%</span>
          </div>
          <div class="stat-icon visits">
            <el-icon><View /></el-icon>
          </div>
        </div>
      </el-card>
    </div>
    
    <!-- 图表区域 -->
    <div class="charts-grid">
      <!-- 用户增长趋势 -->
      <el-card class="chart-card" shadow="hover">
        <template #header>
          <div class="card-header">
            <span>用户增长趋势</span>
            <el-select v-model="userTrendPeriod" size="small" style="width: 100px">
              <el-option label="7天" value="7d" />
              <el-option label="30天" value="30d" />
              <el-option label="90天" value="90d" />
            </el-select>
          </div>
        </template>
        <div ref="userTrendChartRef" class="chart-container"></div>
      </el-card>
      
      <!-- 销售趋势 -->
      <el-card class="chart-card" shadow="hover">
        <template #header>
          <div class="card-header">
            <span>销售趋势</span>
            <el-select v-model="salesTrendPeriod" size="small" style="width: 100px">
              <el-option label="7天" value="7d" />
              <el-option label="30天" value="30d" />
              <el-option label="90天" value="90d" />
            </el-select>
          </div>
        </template>
        <div ref="salesTrendChartRef" class="chart-container"></div>
      </el-card>
    </div>
    
    <!-- 车位状态和楼层分布 -->
    <div class="status-grid">
      <!-- 车位状态分布 -->
      <el-card class="status-card" shadow="hover">
        <template #header>
          <span>车位状态分布</span>
        </template>
        <div ref="statusChartRef" class="chart-container small"></div>
      </el-card>
      
      <!-- 楼层销售情况 -->
      <el-card class="status-card" shadow="hover">
        <template #header>
          <span>楼层销售情况</span>
        </template>
        <div ref="floorChartRef" class="chart-container small"></div>
      </el-card>
      
      <!-- 热门车位 -->
      <el-card class="status-card" shadow="hover">
        <template #header>
          <span>热门车位 TOP 5</span>
        </template>
        <div class="hot-parkings">
          <div
            v-for="(parking, index) in hotParkings"
            :key="parking.id"
            class="hot-parking-item"
          >
            <div class="rank">{{ index + 1 }}</div>
            <div class="info">
              <div class="number">{{ parking.number }}</div>
              <div class="floor">{{ getFloorName(parking.floor) }}</div>
            </div>
            <div class="views">{{ parking.views }} 次浏览</div>
          </div>
        </div>
      </el-card>
    </div>
    
    <!-- 最近活动 -->
    <el-card class="activity-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <span>最近活动</span>
          <el-button type="text" size="small" @click="refreshActivities">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
      </template>
      
      <el-timeline>
        <el-timeline-item
          v-for="activity in recentActivities"
          :key="activity.id"
          :timestamp="formatTime(activity.createdAt)"
          :type="getActivityType(activity.type)"
        >
          <div class="activity-content">
            <div class="activity-title">{{ activity.title }}</div>
            <div class="activity-desc">{{ activity.description }}</div>
          </div>
        </el-timeline-item>
      </el-timeline>
      
      <div v-if="recentActivities.length === 0" class="empty-activities">
        <el-empty description="暂无活动记录" />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import {
  UserFilled,
  OfficeBuilding,
  Money,
  View,
  Refresh
} from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { getDashboardStats, getUserGrowthTrend, getSalesTrend, getParkingStatusDistribution, getFloorSales, getHotParkings, getRecentActivities } from '@/api/dashboard'
import { formatCurrency, formatTime, getFloorName } from '@/utils'
import type { DashboardStats } from '@/types'

// 图表实例
const userTrendChartRef = ref<HTMLElement>()
const salesTrendChartRef = ref<HTMLElement>()
const statusChartRef = ref<HTMLElement>()
const floorChartRef = ref<HTMLElement>()

let userTrendChart: echarts.ECharts | null = null
let salesTrendChart: echarts.ECharts | null = null
let statusChart: echarts.ECharts | null = null
let floorChart: echarts.ECharts | null = null

// 数据状态
const loading = ref(false)
const userTrendPeriod = ref('30d')
const salesTrendPeriod = ref('30d')

// 统计数据
const stats = reactive<DashboardStats>({
  totalUsers: 0,
  totalParkings: 0,
  availableParkings: 0,
  totalSales: 0,
  todayVisits: 0,
  userGrowth: 0,
  salesGrowth: 0,
  visitGrowth: 0
})

// 热门车位
const hotParkings = ref<any[]>([])

// 最近活动
const recentActivities = ref<any[]>([])

// 获取仪表板数据
const fetchDashboardData = async () => {
  try {
    loading.value = true
    
    // 获取统计数据
    const response = await getDashboardStats()
    console.log('仪表板API响应:', response)
    
    if (response && response.success && response.data) {
      const data = response.data
      // 映射后端返回的数据结构到前端
      stats.totalUsers = data.user_stats?.total || 0
      stats.totalParkings = data.parking_stats?.total || 0
      stats.availableParkings = data.parking_stats?.available || 0
      stats.totalSales = data.parking_stats?.sold || 0
      stats.todayVisits = data.user_stats?.today || 0
      stats.userGrowth = 0 // 暂时设为0，后续可以计算增长率
      stats.salesGrowth = data.parking_stats?.sold_rate || 0
      stats.visitGrowth = 0 // 暂时设为0，后续可以计算增长率
    }
    
    // 获取热门车位
    hotParkings.value = await getHotParkings({ limit: 5 })
    
    // 获取最近活动
    recentActivities.value = await getRecentActivities({ limit: 10 })
    
  } catch (error: any) {
    console.error('获取仪表板数据失败:', error)
    ElMessage.error(error.message || '获取数据失败')
  } finally {
    loading.value = false
  }
}

// 初始化用户增长趋势图表
const initUserTrendChart = async () => {
  if (!userTrendChartRef.value) return
  
  try {
    const data = await getUserGrowthTrend({ period: userTrendPeriod.value })
    
    if (userTrendChart) {
      userTrendChart.dispose()
    }
    
    userTrendChart = echarts.init(userTrendChartRef.value)
    
    const option = {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: data.dates,
        axisTick: {
          alignWithLabel: true
        }
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          name: '新增用户',
          type: 'line',
          smooth: true,
          data: data.newUsers,
          itemStyle: {
            color: '#409eff'
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
              { offset: 1, color: 'rgba(64, 158, 255, 0.1)' }
            ])
          }
        },
        {
          name: '累计用户',
          type: 'line',
          smooth: true,
          data: data.totalUsers,
          itemStyle: {
            color: '#67c23a'
          }
        }
      ]
    }
    
    userTrendChart.setOption(option)
    
  } catch (error: any) {
    console.error('初始化用户趋势图表失败:', error)
  }
}

// 初始化销售趋势图表
const initSalesTrendChart = async () => {
  if (!salesTrendChartRef.value) return
  
  try {
    const data = await getSalesTrend({ period: salesTrendPeriod.value })
    
    if (salesTrendChart) {
      salesTrendChart.dispose()
    }
    
    salesTrendChart = echarts.init(salesTrendChartRef.value)
    
    const option = {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        },
        formatter: (params: any) => {
          let result = params[0].name + '<br/>'
          params.forEach((param: any) => {
            result += param.marker + param.seriesName + ': ' + formatCurrency(param.value) + '<br/>'
          })
          return result
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: data.dates,
        axisTick: {
          alignWithLabel: true
        }
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          formatter: (value: number) => formatCurrency(value)
        }
      },
      series: [
        {
          name: '销售额',
          type: 'bar',
          data: data.sales,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#f56c6c' },
              { offset: 1, color: '#f78989' }
            ])
          }
        }
      ]
    }
    
    salesTrendChart.setOption(option)
    
  } catch (error: any) {
    console.error('初始化销售趋势图表失败:', error)
  }
}

// 初始化车位状态分布图表
const initStatusChart = async () => {
  if (!statusChartRef.value) return
  
  try {
    const data = await getParkingStatusDistribution()
    
    if (statusChart) {
      statusChart.dispose()
    }
    
    statusChart = echarts.init(statusChartRef.value)
    
    const option = {
      tooltip: {
        trigger: 'item',
        formatter: '{a} <br/>{b}: {c} ({d}%)'
      },
      legend: {
        orient: 'vertical',
        left: 'left'
      },
      series: [
        {
          name: '车位状态',
          type: 'pie',
          radius: '50%',
          data: [
            { value: data.available, name: '可售', itemStyle: { color: '#67c23a' } },
            { value: data.reserved, name: '已预订', itemStyle: { color: '#e6a23c' } },
            { value: data.sold, name: '已售', itemStyle: { color: '#f56c6c' } },
            { value: data.unavailable, name: '不可售', itemStyle: { color: '#909399' } }
          ],
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          }
        }
      ]
    }
    
    statusChart.setOption(option)
    
  } catch (error: any) {
    console.error('初始化状态分布图表失败:', error)
  }
}

// 初始化楼层销售图表
const initFloorChart = async () => {
  if (!floorChartRef.value) return
  
  try {
    const response = await getFloorSales()
    
    // 添加数据验证和默认值
    const data = response?.data || {}
    const floors = data.floors || []
    const soldCounts = data.soldCounts || []
    
    if (floorChart) {
      floorChart.dispose()
    }
    
    floorChart = echarts.init(floorChartRef.value)
    
    const option = {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: floors.map((floor: number) => getFloorName(floor)),
        axisTick: {
          alignWithLabel: true
        }
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          name: '已售数量',
          type: 'bar',
          data: soldCounts,
          itemStyle: {
            color: '#409eff'
          }
        }
      ]
    }
    
    floorChart.setOption(option)
    
  } catch (error: any) {
    console.error('初始化楼层销售图表失败:', error)
    
    // 即使出错也要初始化一个空图表，避免页面崩溃
    if (floorChartRef.value) {
      if (floorChart) {
        floorChart.dispose()
      }
      
      floorChart = echarts.init(floorChartRef.value)
      
      const emptyOption = {
        title: {
          text: '暂无数据',
          left: 'center',
          top: 'center',
          textStyle: {
            color: '#999',
            fontSize: 14
          }
        },
        xAxis: {
          type: 'category',
          data: []
        },
        yAxis: {
          type: 'value'
        },
        series: [{
          name: '已售数量',
          type: 'bar',
          data: []
        }]
      }
      
      floorChart.setOption(emptyOption)
    }
  }
}

// 获取活动类型
const getActivityType = (type: string) => {
  const typeMap: Record<string, string> = {
    'user_register': 'primary',
    'parking_purchase': 'success',
    'parking_reserve': 'warning',
    'system_update': 'info'
  }
  return typeMap[type] || 'info'
}

// 刷新活动
const refreshActivities = async () => {
  try {
    recentActivities.value = await getRecentActivities(10)
    ElMessage.success('活动数据已刷新')
  } catch (error: any) {
    console.error('刷新活动失败:', error)
    ElMessage.error('刷新失败')
  }
}

// 窗口大小变化时重新调整图表
const handleResize = () => {
  nextTick(() => {
    userTrendChart?.resize()
    salesTrendChart?.resize()
    statusChart?.resize()
    floorChart?.resize()
  })
}

// 监听时间段变化
watch(userTrendPeriod, () => {
  initUserTrendChart()
})

watch(salesTrendPeriod, () => {
  initSalesTrendChart()
})

// 组件挂载
onMounted(async () => {
  await fetchDashboardData()
  
  await nextTick()
  
  // 初始化图表
  await Promise.all([
    initUserTrendChart(),
    initSalesTrendChart(),
    initStatusChart(),
    initFloorChart()
  ])
  
  // 监听窗口大小变化
  window.addEventListener('resize', handleResize)
})

// 组件卸载
onUnmounted(() => {
  // 销毁图表实例
  userTrendChart?.dispose()
  salesTrendChart?.dispose()
  statusChart?.dispose()
  floorChart?.dispose()
  
  // 移除事件监听
  window.removeEventListener('resize', handleResize)
})
</script>

<style lang="scss" scoped>
.dashboard {
  .stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 20px;
    margin-bottom: 20px;
    
    .stat-card {
      .stat-content {
        display: flex;
        justify-content: space-between;
        align-items: center;
        
        .stat-info {
          h3 {
            font-size: 28px;
            font-weight: 600;
            margin: 0 0 8px 0;
            color: var(--text-primary);
          }
          
          p {
            font-size: 14px;
            color: var(--text-secondary);
            margin: 0 0 8px 0;
          }
          
          .stat-change {
            font-size: 12px;
            padding: 2px 6px;
            border-radius: 4px;
            
            &.positive {
              background-color: #f0f9ff;
              color: #67c23a;
            }
            
            &.negative {
              background-color: #fef0f0;
              color: #f56c6c;
            }
            
            &.neutral {
              background-color: #f5f7fa;
              color: var(--text-secondary);
            }
          }
        }
        
        .stat-icon {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          color: white;
          
          &.users {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          }
          
          &.parkings {
            background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
          }
          
          &.sales {
            background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
          }
          
          &.visits {
            background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
          }
        }
      }
    }
  }
  
  .charts-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    margin-bottom: 20px;
    
    .chart-card {
      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      
      .chart-container {
        height: 300px;
      }
    }
  }
  
  .status-grid {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 20px;
    margin-bottom: 20px;
    
    .status-card {
      .chart-container {
        &.small {
          height: 250px;
        }
      }
      
      .hot-parkings {
        .hot-parking-item {
          display: flex;
          align-items: center;
          padding: 12px 0;
          border-bottom: 1px solid var(--border-lighter);
          
          &:last-child {
            border-bottom: none;
          }
          
          .rank {
            width: 30px;
            height: 30px;
            border-radius: 50%;
            background-color: var(--primary-color);
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 600;
            margin-right: 12px;
          }
          
          .info {
            flex: 1;
            
            .number {
              font-weight: 600;
              color: var(--text-primary);
            }
            
            .floor {
              font-size: 12px;
              color: var(--text-secondary);
            }
          }
          
          .views {
            font-size: 12px;
            color: var(--text-secondary);
          }
        }
      }
    }
  }
  
  .activity-card {
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    
    .activity-content {
      .activity-title {
        font-weight: 600;
        color: var(--text-primary);
        margin-bottom: 4px;
      }
      
      .activity-desc {
        font-size: 14px;
        color: var(--text-secondary);
      }
    }
    
    .empty-activities {
      padding: 40px 0;
    }
  }
}

// 响应式设计
@media (max-width: 1200px) {
  .dashboard {
    .charts-grid {
      grid-template-columns: 1fr;
    }
    
    .status-grid {
      grid-template-columns: 1fr 1fr;
    }
  }
}

@media (max-width: 768px) {
  .dashboard {
    .stats-grid {
      grid-template-columns: 1fr;
    }
    
    .status-grid {
      grid-template-columns: 1fr;
    }
  }
}
</style>