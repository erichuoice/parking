import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { io, Socket } from 'socket.io-client'
import { ElNotification } from 'element-plus'
import { getToken } from '@/utils/auth'

interface OnlineStats {
  total_users: number
  anonymous_users: number
  authenticated_users: number
  admin_users: number
  floor_stats: Record<string, number>
}

interface ParkingStatusUpdate {
  parking_id: number
  status: string
  updated_at: string
}

interface CountdownUpdate {
  parking_id: number
  user_id: number
  remaining_time: number
  status: string
}

export const useWebSocketStore = defineStore('websocket', () => {
  const socket = ref<Socket | null>(null)
  const connected = ref(false)
  const onlineStats = ref<OnlineStats>({
    total_users: 0,
    anonymous_users: 0,
    authenticated_users: 0,
    admin_users: 0,
    floor_stats: {}
  })
  const reconnectAttempts = ref(0)
  const maxReconnectAttempts = 5

  // 计算属性
  const isConnected = computed(() => connected.value)

  // 连接WebSocket
  const connect = () => {
    if (socket.value?.connected) {
      return
    }

    const token = getToken()
    if (!token) {
      console.warn('No token found, cannot connect to WebSocket')
      return
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001'
    
    socket.value = io(socketUrl, {
      auth: {
        token: token
      },
      transports: ['websocket', 'polling'],
      timeout: 10000,
      forceNew: true
    })

    // 连接成功
    socket.value.on('connect', () => {
      console.log('WebSocket connected')
      connected.value = true
      reconnectAttempts.value = 0
      
      // 加入管理员房间
      socket.value?.emit('join_admin_room')
      
      // 获取在线统计
      socket.value?.emit('get_online_stats')
    })

    // 连接断开
    socket.value.on('disconnect', (reason) => {
      console.log('WebSocket disconnected:', reason)
      connected.value = false
      
      // 自动重连
      if (reason === 'io server disconnect') {
        // 服务器主动断开，不重连
        return
      }
      
      if (reconnectAttempts.value < maxReconnectAttempts) {
        setTimeout(() => {
          reconnectAttempts.value++
          connect()
        }, 3000 * reconnectAttempts.value)
      }
    })

    // 连接错误
    socket.value.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error)
      connected.value = false
    })

    // 认证错误
    socket.value.on('auth_error', (data) => {
      console.error('WebSocket auth error:', data)
      ElNotification.error({
        title: '认证失败',
        message: data.message || 'WebSocket认证失败，请重新登录'
      })
      disconnect()
    })

    // 在线统计更新
    socket.value.on('online_stats', (data: OnlineStats) => {
      onlineStats.value = data
    })

    // 车位状态更新
    socket.value.on('parking_status_update', (data: ParkingStatusUpdate) => {
      console.log('Parking status updated:', data)
      // 可以在这里触发页面数据刷新
      ElNotification.info({
        title: '车位状态更新',
        message: `车位 ${data.parking_id} 状态已更新为 ${getStatusText(data.status)}`,
        duration: 3000
      })
    })

    // 认购倒计时更新
    socket.value.on('purchase_countdown', (data: CountdownUpdate) => {
      console.log('Purchase countdown:', data)
      if (data.remaining_time <= 60 && data.remaining_time > 0) {
        ElNotification.warning({
          title: '认购倒计时',
          message: `车位 ${data.parking_id} 认购倒计时还剩 ${data.remaining_time} 秒`,
          duration: 2000
        })
      }
    })

    // 系统通知
    socket.value.on('system_notification', (data: any) => {
      ElNotification({
        title: data.title || '系统通知',
        message: data.message,
        type: data.type || 'info',
        duration: data.duration || 4500
      })
    })

    // 心跳响应
    socket.value.on('pong', (data) => {
      console.log('Heartbeat response:', data)
    })
  }

  // 断开连接
  const disconnect = () => {
    if (socket.value) {
      socket.value.disconnect()
      socket.value = null
    }
    connected.value = false
    reconnectAttempts.value = 0
  }

  // 发送心跳
  const sendHeartbeat = () => {
    if (socket.value?.connected) {
      socket.value.emit('ping', { timestamp: Date.now() })
    }
  }

  // 获取在线统计
  const getOnlineStats = () => {
    if (socket.value?.connected) {
      socket.value.emit('get_online_stats')
    }
  }

  // 广播系统通知
  const broadcastNotification = (notification: {
    title: string
    message: string
    type?: 'success' | 'warning' | 'info' | 'error'
    target?: 'all' | 'users' | 'admins'
  }) => {
    if (socket.value?.connected) {
      socket.value.emit('broadcast_notification', notification)
    }
  }

  // 获取状态文本
  const getStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
      'available': '可售',
      'reserved': '已预订',
      'sold': '已售出',
      'unavailable': '不可售'
    }
    return statusMap[status] || status
  }

  return {
    socket,
    connected,
    onlineStats,
    isConnected,
    connect,
    disconnect,
    sendHeartbeat,
    getOnlineStats,
    broadcastNotification
  }
})