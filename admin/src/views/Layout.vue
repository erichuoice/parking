<template>
  <div class="layout-container">
    <el-container>
      <!-- 侧边栏 -->
      <el-aside :width="isCollapse ? '64px' : '200px'" class="sidebar">
        <div class="logo">
          <img v-if="!isCollapse" src="/logo.png" alt="Logo" class="logo-img">
          <span v-if="!isCollapse" class="logo-text">车位管理</span>
          <i v-else class="el-icon-s-home logo-icon"></i>
        </div>
        
        <el-menu
          :default-active="activeMenu"
          :collapse="isCollapse"
          :unique-opened="false"
          class="sidebar-menu"
          router
        >
          <el-menu-item index="/dashboard">
            <el-icon><DataBoard /></el-icon>
            <template #title>仪表板</template>
          </el-menu-item>
          
          <el-menu-item index="/users">
            <el-icon><User /></el-icon>
            <template #title>客户管理</template>
          </el-menu-item>
          
          <el-sub-menu index="parking">
            <template #title>
              <el-icon><OfficeBuilding /></el-icon>
              <span>车位管理</span>
            </template>
            <el-menu-item index="/parking/list">车位列表</el-menu-item>
            <el-menu-item index="/parking/statistics">车位统计</el-menu-item>
          </el-sub-menu>
          
          <el-sub-menu index="system">
            <template #title>
              <el-icon><Setting /></el-icon>
              <span>系统管理</span>
            </template>
            <el-menu-item index="/system/settings">系统设置</el-menu-item>
            <el-menu-item index="/system/logs">操作日志</el-menu-item>
          </el-sub-menu>
        </el-menu>
      </el-aside>
      
      <!-- 主内容区 -->
      <el-container>
        <!-- 顶部导航栏 -->
        <el-header class="header">
          <div class="header-left">
            <el-button
              type="text"
              size="large"
              @click="toggleSidebar"
            >
              <el-icon><Expand v-if="isCollapse" /><Fold v-else /></el-icon>
            </el-button>
            
            <el-breadcrumb separator="/" class="breadcrumb">
              <el-breadcrumb-item
                v-for="item in breadcrumbList"
                :key="item.path"
                :to="item.path"
              >
                {{ item.title }}
              </el-breadcrumb-item>
            </el-breadcrumb>
          </div>
          
          <div class="header-right">
            <!-- WebSocket 连接状态 -->
            <el-tooltip
              :content="wsStore.isConnected ? 'WebSocket已连接' : 'WebSocket未连接'"
              placement="bottom"
            >
              <el-badge
                :is-dot="wsStore.isConnected"
                :type="wsStore.isConnected ? 'success' : 'danger'"
                class="ws-status"
              >
                <el-icon><Connection /></el-icon>
              </el-badge>
            </el-tooltip>
            
            <!-- 在线统计 -->
            <div class="online-stats">
              <el-tooltip content="在线用户数" placement="bottom">
                <span class="stat-item">
                  <el-icon><UserFilled /></el-icon>
                  {{ wsStore.onlineStats.users }}
                </span>
              </el-tooltip>
              <el-tooltip content="在线管理员数" placement="bottom">
                <span class="stat-item">
                  <el-icon><Avatar /></el-icon>
                  {{ wsStore.onlineStats.admins }}
                </span>
              </el-tooltip>
            </div>
            
            <!-- 全屏按钮 -->
            <el-button
              type="text"
              size="large"
              @click="toggleFullscreen"
            >
              <el-icon><FullScreen v-if="!isFullscreen" /><Aim v-else /></el-icon>
            </el-button>
            
            <!-- 用户菜单 -->
            <el-dropdown @command="handleCommand">
              <span class="user-info">
                <el-avatar :size="32" :src="authStore.user?.avatar">
                  <el-icon><UserFilled /></el-icon>
                </el-avatar>
                <span class="username">{{ authStore.user?.username }}</span>
                <el-icon class="el-icon--right"><ArrowDown /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">
                    <el-icon><User /></el-icon>
                    个人资料
                  </el-dropdown-item>
                  <el-dropdown-item command="password">
                    <el-icon><Lock /></el-icon>
                    修改密码
                  </el-dropdown-item>
                  <el-dropdown-item divided command="logout">
                    <el-icon><SwitchButton /></el-icon>
                    退出登录
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </el-header>
        
        <!-- 主内容 -->
        <el-main class="main-content">
          <router-view v-slot="{ Component }">
            <transition name="fade-transform" mode="out-in">
              <component :is="Component" />
            </transition>
          </router-view>
        </el-main>
      </el-container>
    </el-container>
    
    <!-- 修改密码对话框 -->
    <el-dialog
      v-model="passwordDialogVisible"
      title="修改密码"
      width="400px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="passwordFormRef"
        :model="passwordForm"
        :rules="passwordRules"
        label-width="80px"
      >
        <el-form-item label="原密码" prop="oldPassword">
          <el-input
            v-model="passwordForm.oldPassword"
            type="password"
            show-password
            placeholder="请输入原密码"
          />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="passwordForm.newPassword"
            type="password"
            show-password
            placeholder="请输入新密码"
          />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="passwordForm.confirmPassword"
            type="password"
            show-password
            placeholder="请再次输入新密码"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="passwordDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="passwordLoading" @click="handleChangePassword">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import {
  DataBoard,
  User,
  OfficeBuilding,
  Setting,
  Expand,
  Fold,
  Connection,
  UserFilled,
  Avatar,
  FullScreen,
  Aim,
  ArrowDown,
  Lock,
  SwitchButton
} from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { useWebSocketStore } from '@/stores/websocket'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const wsStore = useWebSocketStore()

// 侧边栏折叠状态
const isCollapse = ref(false)

// 全屏状态
const isFullscreen = ref(false)

// 修改密码对话框
const passwordDialogVisible = ref(false)
const passwordLoading = ref(false)
const passwordFormRef = ref<FormInstance>()

// 修改密码表单
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 修改密码表单验证规则
const passwordRules: FormRules = {
  oldPassword: [
    { required: true, message: '请输入原密码', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在 6 到 20 个字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== passwordForm.newPassword) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

// 当前激活的菜单
const activeMenu = computed(() => {
  const { path } = route
  if (path.startsWith('/parking')) {
    return path
  }
  return path
})

// 面包屑导航
const breadcrumbList = computed(() => {
  const { matched } = route
  const breadcrumbs = matched
    .filter(item => item.meta && item.meta.title)
    .map(item => ({
      path: item.path,
      title: item.meta.title as string
    }))
  
  // 如果没有匹配到，根据路径生成
  if (breadcrumbs.length === 0) {
    const pathMap: Record<string, string> = {
      '/dashboard': '仪表板',
      '/users': '客户管理',
      '/parking/list': '车位列表',
      '/parking/statistics': '车位统计',
      '/system/settings': '系统设置',
      '/system/logs': '操作日志'
    }
    
    const title = pathMap[route.path] || '未知页面'
    return [{ path: route.path, title }]
  }
  
  return breadcrumbs
})

// 切换侧边栏
const toggleSidebar = () => {
  isCollapse.value = !isCollapse.value
}

// 切换全屏
const toggleFullscreen = () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen()
    isFullscreen.value = true
  } else {
    document.exitFullscreen()
    isFullscreen.value = false
  }
}

// 处理用户菜单命令
const handleCommand = (command: string) => {
  switch (command) {
    case 'profile':
      // TODO: 打开个人资料页面
      ElMessage.info('个人资料功能开发中')
      break
    case 'password':
      passwordDialogVisible.value = true
      break
    case 'logout':
      handleLogout()
      break
  }
}

// 处理修改密码
const handleChangePassword = async () => {
  if (!passwordFormRef.value) return
  
  try {
    await passwordFormRef.value.validate()
    passwordLoading.value = true
    
    // TODO: 调用修改密码API
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    ElMessage.success('密码修改成功')
    passwordDialogVisible.value = false
    
    // 重置表单
    passwordFormRef.value.resetFields()
    
  } catch (error: any) {
    console.error('修改密码失败:', error)
    ElMessage.error(error.message || '修改密码失败')
  } finally {
    passwordLoading.value = false
  }
}

// 处理退出登录
const handleLogout = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要退出登录吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await authStore.logout()
    ElMessage.success('已退出登录')
    router.push('/login')
    
  } catch (error) {
    // 用户取消
  }
}

// 监听全屏状态变化
const handleFullscreenChange = () => {
  isFullscreen.value = !!document.fullscreenElement
}

// 组件挂载时的操作
onMounted(() => {
  document.addEventListener('fullscreenchange', handleFullscreenChange)
  
  // 连接WebSocket
  if (!wsStore.isConnected) {
    wsStore.connect()
  }
})

// 组件卸载时的清理
onUnmounted(() => {
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
})

// 监听路由变化，重置修改密码表单
watch(() => route.path, () => {
  if (passwordFormRef.value) {
    passwordFormRef.value.resetFields()
  }
  passwordDialogVisible.value = false
})
</script>

<style lang="scss" scoped>
.layout-container {
  height: 100vh;
  
  .el-container {
    height: 100%;
  }
}

.sidebar {
  background-color: #304156;
  transition: width 0.28s;
  
  .logo {
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #2b2f3a;
    
    .logo-img {
      width: 32px;
      height: 32px;
      margin-right: 8px;
    }
    
    .logo-text {
      font-size: 16px;
      font-weight: 600;
      color: white;
    }
    
    .logo-icon {
      font-size: 24px;
      color: white;
    }
  }
  
  .sidebar-menu {
    border-right: none;
    background-color: #304156;
    
    :deep(.el-menu-item) {
      color: #bfcbd9;
      
      &:hover {
        background-color: #263445;
        color: #409eff;
      }
      
      &.is-active {
        background-color: #409eff;
        color: white;
      }
    }
    
    :deep(.el-sub-menu) {
      .el-sub-menu__title {
        color: #bfcbd9;
        
        &:hover {
          background-color: #263445;
          color: #409eff;
        }
      }
      
      .el-menu {
        background-color: #1f2d3d;
        
        .el-menu-item {
          color: #bfcbd9;
          
          &:hover {
            background-color: #001528;
            color: #409eff;
          }
          
          &.is-active {
            background-color: #409eff;
            color: white;
          }
        }
      }
    }
  }
}

.header {
  background-color: white;
  border-bottom: 1px solid var(--border-base);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  
  .header-left {
    display: flex;
    align-items: center;
    
    .breadcrumb {
      margin-left: 20px;
    }
  }
  
  .header-right {
    display: flex;
    align-items: center;
    gap: 16px;
    
    .ws-status {
      cursor: pointer;
    }
    
    .online-stats {
      display: flex;
      gap: 12px;
      
      .stat-item {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 14px;
        color: var(--text-secondary);
      }
    }
    
    .user-info {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      padding: 8px;
      border-radius: 4px;
      transition: background-color 0.3s;
      
      &:hover {
        background-color: var(--bg-color-page);
      }
      
      .username {
        font-size: 14px;
        color: var(--text-primary);
      }
    }
  }
}

.main-content {
  background-color: var(--bg-color-page);
  padding: 20px;
  overflow-y: auto;
}

// 页面切换动画
.fade-transform-leave-active,
.fade-transform-enter-active {
  transition: all 0.3s;
}

.fade-transform-enter-from {
  opacity: 0;
  transform: translateX(-30px);
}

.fade-transform-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

// 响应式设计
@media (max-width: 768px) {
  .header {
    padding: 0 10px;
    
    .header-left {
      .breadcrumb {
        display: none;
      }
    }
    
    .header-right {
      gap: 8px;
      
      .online-stats {
        display: none;
      }
      
      .user-info {
        .username {
          display: none;
        }
      }
    }
  }
  
  .main-content {
    padding: 10px;
  }
}
</style>