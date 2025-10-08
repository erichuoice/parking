<template>
  <div class="settings-page">
    <!-- 工具栏 -->
    <div class="toolbar">
      <div class="toolbar-left">
        <h2>系统设置</h2>
        <p>管理系统配置和参数设置</p>
      </div>
    </div>
    
    <el-row :gutter="20">
      <!-- 左侧设置菜单 -->
      <el-col :span="6">
        <el-card class="settings-menu" shadow="never">
          <el-menu
            v-model:default-active="activeTab"
            @select="handleTabChange"
            class="menu"
          >
            <el-menu-item index="basic">
              <el-icon><Setting /></el-icon>
              <span>基础设置</span>
            </el-menu-item>
            <el-menu-item index="wechat">
              <el-icon><ChatDotRound /></el-icon>
              <span>微信配置</span>
            </el-menu-item>
            <el-menu-item index="payment">
              <el-icon><CreditCard /></el-icon>
              <span>支付配置</span>
            </el-menu-item>
            <el-menu-item index="notification">
              <el-icon><Bell /></el-icon>
              <span>通知设置</span>
            </el-menu-item>
            <el-menu-item index="logs">
              <el-icon><Document /></el-icon>
              <span>操作日志</span>
            </el-menu-item>
            <el-menu-item index="system">
              <el-icon><Monitor /></el-icon>
              <span>系统信息</span>
            </el-menu-item>
            <el-menu-item index="backup">
              <el-icon><FolderOpened /></el-icon>
              <span>数据备份</span>
            </el-menu-item>
          </el-menu>
        </el-card>
      </el-col>
      
      <!-- 右侧设置内容 -->
      <el-col :span="18">
        <!-- 基础设置 -->
        <el-card v-show="activeTab === 'basic'" class="settings-content" shadow="never">
          <template #header>
            <div class="card-header">
              <span>基础设置</span>
              <el-button type="primary" @click="saveBasicSettings">保存设置</el-button>
            </div>
          </template>
          
          <el-form :model="basicSettings" label-width="120px" class="settings-form">
            <el-form-item label="系统名称">
              <el-input v-model="basicSettings.systemName" placeholder="请输入系统名称" />
            </el-form-item>
            
            <el-form-item label="系统描述">
              <el-input
                v-model="basicSettings.systemDescription"
                type="textarea"
                :rows="3"
                placeholder="请输入系统描述"
              />
            </el-form-item>
            
            <el-form-item label="联系电话">
              <el-input v-model="basicSettings.contactPhone" placeholder="请输入联系电话" />
            </el-form-item>
            
            <el-form-item label="联系邮箱">
              <el-input v-model="basicSettings.contactEmail" placeholder="请输入联系邮箱" />
            </el-form-item>
            
            <el-form-item label="公司地址">
              <el-input v-model="basicSettings.companyAddress" placeholder="请输入公司地址" />
            </el-form-item>
            
            <el-form-item label="开盘时间">
              <el-date-picker
                v-model="basicSettings.openingTime"
                type="datetime"
                placeholder="选择开盘时间"
                format="YYYY-MM-DD HH:mm:ss"
                value-format="YYYY-MM-DD HH:mm:ss"
              />
            </el-form-item>
            
            <el-form-item label="是否开启注册">
              <el-switch v-model="basicSettings.enableRegistration" />
            </el-form-item>
            
            <el-form-item label="是否开启购买">
              <el-switch v-model="basicSettings.enablePurchase" />
            </el-form-item>
          </el-form>
        </el-card>
        
        <!-- 微信配置 -->
        <el-card v-show="activeTab === 'wechat'" class="settings-content" shadow="never">
          <template #header>
            <div class="card-header">
              <span>微信配置</span>
              <el-button type="primary" @click="saveWechatSettings">保存设置</el-button>
            </div>
          </template>
          
          <el-form :model="wechatSettings" label-width="120px" class="settings-form">
            <el-form-item label="AppID">
              <el-input v-model="wechatSettings.appId" placeholder="请输入微信小程序AppID" />
            </el-form-item>
            
            <el-form-item label="AppSecret">
              <el-input
                v-model="wechatSettings.appSecret"
                type="password"
                placeholder="请输入微信小程序AppSecret"
                show-password
              />
            </el-form-item>
            
            <el-form-item label="商户号">
              <el-input v-model="wechatSettings.mchId" placeholder="请输入微信支付商户号" />
            </el-form-item>
            
            <el-form-item label="API密钥">
              <el-input
                v-model="wechatSettings.apiKey"
                type="password"
                placeholder="请输入微信支付API密钥"
                show-password
              />
            </el-form-item>
            
            <el-form-item label="证书路径">
              <el-input v-model="wechatSettings.certPath" placeholder="请输入证书文件路径" />
            </el-form-item>
            
            <el-form-item label="私钥路径">
              <el-input v-model="wechatSettings.keyPath" placeholder="请输入私钥文件路径" />
            </el-form-item>
          </el-form>
        </el-card>
        
        <!-- 支付配置 -->
        <el-card v-show="activeTab === 'payment'" class="settings-content" shadow="never">
          <template #header>
            <div class="card-header">
              <span>支付配置</span>
              <el-button type="primary" @click="savePaymentSettings">保存设置</el-button>
            </div>
          </template>
          
          <el-form :model="paymentSettings" label-width="120px" class="settings-form">
            <el-form-item label="支付超时时间">
              <el-input v-model="paymentSettings.paymentTimeout" type="number" placeholder="分钟">
                <template #suffix>分钟</template>
              </el-input>
            </el-form-item>
            
            <el-form-item label="预约保留时间">
              <el-input v-model="paymentSettings.reservationTimeout" type="number" placeholder="分钟">
                <template #suffix>分钟</template>
              </el-input>
            </el-form-item>
            
            <el-form-item label="最低支付金额">
              <el-input v-model="paymentSettings.minPaymentAmount" type="number" placeholder="元">
                <template #suffix>元</template>
              </el-input>
            </el-form-item>
            
            <el-form-item label="手续费率">
              <el-input v-model="paymentSettings.feeRate" type="number" placeholder="%">
                <template #suffix>%</template>
              </el-input>
            </el-form-item>
            
            <el-form-item label="是否启用支付">
              <el-switch v-model="paymentSettings.enablePayment" />
            </el-form-item>
            
            <el-form-item label="是否启用退款">
              <el-switch v-model="paymentSettings.enableRefund" />
            </el-form-item>
          </el-form>
        </el-card>
        
        <!-- 通知设置 -->
        <el-card v-show="activeTab === 'notification'" class="settings-content" shadow="never">
          <template #header>
            <div class="card-header">
              <span>通知设置</span>
              <el-button type="primary" @click="saveNotificationSettings">保存设置</el-button>
            </div>
          </template>
          
          <el-form :model="notificationSettings" label-width="120px" class="settings-form">
            <el-form-item label="邮件通知">
              <el-switch v-model="notificationSettings.enableEmail" />
            </el-form-item>
            
            <el-form-item label="短信通知">
              <el-switch v-model="notificationSettings.enableSms" />
            </el-form-item>
            
            <el-form-item label="微信通知">
              <el-switch v-model="notificationSettings.enableWechat" />
            </el-form-item>
            
            <el-form-item label="SMTP服务器">
              <el-input v-model="notificationSettings.smtpHost" placeholder="请输入SMTP服务器地址" />
            </el-form-item>
            
            <el-form-item label="SMTP端口">
              <el-input v-model="notificationSettings.smtpPort" type="number" placeholder="请输入SMTP端口" />
            </el-form-item>
            
            <el-form-item label="邮箱账号">
              <el-input v-model="notificationSettings.emailAccount" placeholder="请输入邮箱账号" />
            </el-form-item>
            
            <el-form-item label="邮箱密码">
              <el-input
                v-model="notificationSettings.emailPassword"
                type="password"
                placeholder="请输入邮箱密码"
                show-password
              />
            </el-form-item>
          </el-form>
        </el-card>
        
        <!-- 操作日志 -->
        <el-card v-show="activeTab === 'logs'" class="settings-content" shadow="never">
          <template #header>
            <div class="card-header">
              <span>操作日志</span>
              <div class="header-actions">
                <el-button type="warning" @click="exportLogs">
                  <el-icon><Download /></el-icon>
                  导出日志
                </el-button>
                <el-button type="danger" @click="clearLogs">
                  <el-icon><Delete /></el-icon>
                  清空日志
                </el-button>
              </div>
            </div>
          </template>
          
          <!-- 日志筛选 -->
          <el-form :model="logFilter" :inline="true" class="log-filter">
            <el-form-item label="操作人">
              <el-input v-model="logFilter.operator" placeholder="请输入操作人" clearable />
            </el-form-item>
            <el-form-item label="操作类型">
              <el-select v-model="logFilter.action" placeholder="请选择操作类型" clearable>
                <el-option label="登录" value="login" />
                <el-option label="登出" value="logout" />
                <el-option label="创建" value="create" />
                <el-option label="更新" value="update" />
                <el-option label="删除" value="delete" />
              </el-select>
            </el-form-item>
            <el-form-item label="时间范围">
              <el-date-picker
                v-model="logFilter.dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                format="YYYY-MM-DD"
                value-format="YYYY-MM-DD"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="fetchLogs">
                <el-icon><Search /></el-icon>
                搜索
              </el-button>
            </el-form-item>
          </el-form>
          
          <!-- 日志表格 -->
          <el-table v-loading="logsLoading" :data="logsList" stripe>
            <el-table-column prop="id" label="ID" width="80" />
            <el-table-column prop="operator" label="操作人" width="120" />
            <el-table-column prop="action" label="操作类型" width="100">
              <template #default="{ row }">
                <el-tag :type="getActionType(row.action)" size="small">
                  {{ getActionText(row.action) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="resource" label="操作对象" width="120" />
            <el-table-column prop="description" label="操作描述" min-width="200" />
            <el-table-column prop="ip" label="IP地址" width="140" />
            <el-table-column prop="userAgent" label="用户代理" min-width="200" show-overflow-tooltip />
            <el-table-column prop="createdAt" label="操作时间" width="160">
              <template #default="{ row }">
                {{ formatTime(row.createdAt) }}
              </template>
            </el-table-column>
          </el-table>
          
          <!-- 分页 -->
          <div class="pagination-wrapper">
            <el-pagination
              v-model:current-page="logPagination.page"
              v-model:page-size="logPagination.size"
              :total="logPagination.total"
              :page-sizes="[10, 20, 50, 100]"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleLogSizeChange"
              @current-change="handleLogCurrentChange"
            />
          </div>
        </el-card>
        
        <!-- 系统信息 -->
        <el-card v-show="activeTab === 'system'" class="settings-content" shadow="never">
          <template #header>
            <div class="card-header">
              <span>系统信息</span>
              <el-button type="primary" @click="fetchSystemInfo">
                <el-icon><Refresh /></el-icon>
                刷新信息
              </el-button>
            </div>
          </template>
          
          <div class="system-info">
            <el-descriptions :column="2" border>
              <el-descriptions-item label="系统版本">{{ systemInfo.version }}</el-descriptions-item>
              <el-descriptions-item label="运行时间">{{ systemInfo.uptime }}</el-descriptions-item>
              <el-descriptions-item label="CPU使用率">{{ systemInfo.cpuUsage }}%</el-descriptions-item>
              <el-descriptions-item label="内存使用率">{{ systemInfo.memoryUsage }}%</el-descriptions-item>
              <el-descriptions-item label="磁盘使用率">{{ systemInfo.diskUsage }}%</el-descriptions-item>
              <el-descriptions-item label="数据库大小">{{ systemInfo.dbSize }}</el-descriptions-item>
              <el-descriptions-item label="在线用户数">{{ systemInfo.onlineUsers }}</el-descriptions-item>
              <el-descriptions-item label="总用户数">{{ systemInfo.totalUsers }}</el-descriptions-item>
              <el-descriptions-item label="总车位数">{{ systemInfo.totalParking }}</el-descriptions-item>
              <el-descriptions-item label="已售车位数">{{ systemInfo.soldParking }}</el-descriptions-item>
            </el-descriptions>
            
            <div class="system-actions">
              <el-button type="warning" @click="clearCache">
                <el-icon><Delete /></el-icon>
                清理缓存
              </el-button>
              <el-button type="danger" @click="restartSystem">
                <el-icon><RefreshRight /></el-icon>
                重启系统
              </el-button>
            </div>
          </div>
        </el-card>
        
        <!-- 数据备份 -->
        <el-card v-show="activeTab === 'backup'" class="settings-content" shadow="never">
          <template #header>
            <div class="card-header">
              <span>数据备份</span>
              <el-button type="primary" @click="createBackup">
                <el-icon><FolderAdd /></el-icon>
                创建备份
              </el-button>
            </div>
          </template>
          
          <el-table v-loading="backupsLoading" :data="backupsList" stripe>
            <el-table-column prop="id" label="ID" width="80" />
            <el-table-column prop="filename" label="文件名" min-width="200" />
            <el-table-column prop="size" label="文件大小" width="120">
              <template #default="{ row }">
                {{ formatFileSize(row.size) }}
              </template>
            </el-table-column>
            <el-table-column prop="createdAt" label="创建时间" width="160">
              <template #default="{ row }">
                {{ formatTime(row.createdAt) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200">
              <template #default="{ row }">
                <el-button type="text" size="small" @click="downloadBackup(row)">
                  <el-icon><Download /></el-icon>
                  下载
                </el-button>
                <el-button
                  type="text"
                  size="small"
                  class="text-danger"
                  @click="deleteBackup(row)"
                >
                  <el-icon><Delete /></el-icon>
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Setting,
  ChatDotRound,
  CreditCard,
  Bell,
  Document,
  Monitor,
  FolderOpened,
  Download,
  Delete,
  Search,
  Refresh,
  RefreshRight,
  FolderAdd
} from '@element-plus/icons-vue'
import {
  getSystemSettings,
  updateSystemSettings,
  getAdminLogs,
  exportAdminLogs,
  clearAdminLogs,
  getSystemInfo,
  clearCache,
  restartSystem,
  getBackups,
  backupDatabase as createBackupApi,
  downloadBackup as downloadBackupApi,
  deleteBackup as deleteBackupApi
} from '@/api/system'
import { formatTime, formatFileSize } from '@/utils'
import type { AdminLog, PaginationParams } from '@/types'

// 当前激活的标签页
const activeTab = ref('basic')

// 加载状态
const logsLoading = ref(false)
const backupsLoading = ref(false)

// 基础设置
const basicSettings = reactive({
  systemName: '恒兆公馆车位开盘系统',
  systemDescription: '专业的车位销售管理系统',
  contactPhone: '400-123-4567',
  contactEmail: 'contact@example.com',
  companyAddress: '上海市浦东新区xxx路xxx号',
  openingTime: '',
  enableRegistration: true,
  enablePurchase: true
})

// 微信配置
const wechatSettings = reactive({
  appId: '',
  appSecret: '',
  mchId: '',
  apiKey: '',
  certPath: '',
  keyPath: ''
})

// 支付配置
const paymentSettings = reactive({
  paymentTimeout: 30,
  reservationTimeout: 15,
  minPaymentAmount: 1000,
  feeRate: 0.6,
  enablePayment: true,
  enableRefund: true
})

// 通知设置
const notificationSettings = reactive({
  enableEmail: true,
  enableSms: false,
  enableWechat: true,
  smtpHost: 'smtp.qq.com',
  smtpPort: 587,
  emailAccount: '',
  emailPassword: ''
})

// 日志相关
const logsList = ref<AdminLog[]>([])
const logFilter = reactive({
  operator: '',
  action: '',
  dateRange: []
})
const logPagination = reactive<PaginationParams>({
  page: 1,
  size: 20,
  total: 0
})

// 系统信息
const systemInfo = reactive({
  version: '1.0.0',
  uptime: '0天0小时0分钟',
  cpuUsage: 0,
  memoryUsage: 0,
  diskUsage: 0,
  dbSize: '0MB',
  onlineUsers: 0,
  totalUsers: 0,
  totalParking: 0,
  soldParking: 0
})

// 备份列表
const backupsList = ref<any[]>([])

// 切换标签页
const handleTabChange = (key: string) => {
  activeTab.value = key
  
  if (key === 'logs') {
    fetchLogs()
  } else if (key === 'system') {
    fetchSystemInfo()
  } else if (key === 'backup') {
    fetchBackups()
  }
}

// 获取系统设置
const fetchSystemSettings = async () => {
  try {
    const response = await getSystemSettings()
    const settings = response.data
    
    // 更新各个设置对象
    Object.assign(basicSettings, settings.basic || {})
    Object.assign(wechatSettings, settings.wechat || {})
    Object.assign(paymentSettings, settings.payment || {})
    Object.assign(notificationSettings, settings.notification || {})
    
  } catch (error: any) {
    console.error('获取系统设置失败:', error)
  }
}

// 保存基础设置
const saveBasicSettings = async () => {
  try {
    await updateSystemSettings('basic', basicSettings)
    ElMessage.success('基础设置保存成功')
  } catch (error: any) {
    console.error('保存基础设置失败:', error)
    ElMessage.error(error.message || '保存失败')
  }
}

// 保存微信配置
const saveWechatSettings = async () => {
  try {
    await updateSystemSettings('wechat', wechatSettings)
    ElMessage.success('微信配置保存成功')
  } catch (error: any) {
    console.error('保存微信配置失败:', error)
    ElMessage.error(error.message || '保存失败')
  }
}

// 保存支付配置
const savePaymentSettings = async () => {
  try {
    await updateSystemSettings('payment', paymentSettings)
    ElMessage.success('支付配置保存成功')
  } catch (error: any) {
    console.error('保存支付配置失败:', error)
    ElMessage.error(error.message || '保存失败')
  }
}

// 保存通知设置
const saveNotificationSettings = async () => {
  try {
    await updateSystemSettings('notification', notificationSettings)
    ElMessage.success('通知设置保存成功')
  } catch (error: any) {
    console.error('保存通知设置失败:', error)
    ElMessage.error(error.message || '保存失败')
  }
}

// 获取操作日志
const fetchLogs = async () => {
  try {
    logsLoading.value = true
    
    const params = {
      page: logPagination.page,
      size: logPagination.size,
      ...logFilter
    }
    
    // 处理日期范围
    if (logFilter.dateRange && logFilter.dateRange.length === 2) {
      params.startDate = logFilter.dateRange[0]
      params.endDate = logFilter.dateRange[1]
    }
    delete params.dateRange
    
    const response = await getAdminLogs(params)
    logsList.value = response.data
    logPagination.total = response.total
    
  } catch (error: any) {
    console.error('获取操作日志失败:', error)
    ElMessage.error(error.message || '获取操作日志失败')
  } finally {
    logsLoading.value = false
  }
}

// 日志分页大小变化
const handleLogSizeChange = (size: number) => {
  logPagination.size = size
  logPagination.page = 1
  fetchLogs()
}

// 日志当前页变化
const handleLogCurrentChange = (page: number) => {
  logPagination.page = page
  fetchLogs()
}

// 获取操作类型样式
const getActionType = (action: string) => {
  const typeMap: Record<string, string> = {
    login: 'success',
    logout: 'info',
    create: 'primary',
    update: 'warning',
    delete: 'danger'
  }
  return typeMap[action] || 'info'
}

// 获取操作类型文本
const getActionText = (action: string) => {
  const textMap: Record<string, string> = {
    login: '登录',
    logout: '登出',
    create: '创建',
    update: '更新',
    delete: '删除'
  }
  return textMap[action] || action
}

// 导出日志
const exportLogs = async () => {
  try {
    const params = { ...logFilter }
    
    // 处理日期范围
    if (logFilter.dateRange && logFilter.dateRange.length === 2) {
      params.startDate = logFilter.dateRange[0]
      params.endDate = logFilter.dateRange[1]
    }
    delete params.dateRange
    
    await exportAdminLogs(params)
    ElMessage.success('导出成功，请查看下载文件')
    
  } catch (error: any) {
    console.error('导出日志失败:', error)
    ElMessage.error(error.message || '导出失败')
  }
}

// 清空日志
const clearLogs = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要清空所有操作日志吗？此操作不可恢复！',
      '确认清空',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
    )
    
    await clearAdminLogs()
    ElMessage.success('日志清空成功')
    fetchLogs()
    
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('清空日志失败:', error)
      ElMessage.error(error.message || '清空失败')
    }
  }
}

// 获取系统信息
const fetchSystemInfo = async () => {
  try {
    const response = await getSystemInfo()
    Object.assign(systemInfo, response.data)
  } catch (error: any) {
    console.error('获取系统信息失败:', error)
    ElMessage.error(error.message || '获取系统信息失败')
  }
}

// 清理缓存
const clearCache = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要清理系统缓存吗？',
      '确认清理',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await clearCache()
    ElMessage.success('缓存清理成功')
    
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('清理缓存失败:', error)
      ElMessage.error(error.message || '清理失败')
    }
  }
}

// 重启系统
const restartSystem = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要重启系统吗？重启期间服务将暂时不可用！',
      '确认重启',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
    )
    
    await restartSystem()
    ElMessage.success('系统重启指令已发送')
    
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('重启系统失败:', error)
      ElMessage.error(error.message || '重启失败')
    }
  }
}

// 获取备份列表
const fetchBackups = async () => {
  try {
    backupsLoading.value = true
    const response = await getBackups()
    backupsList.value = response.data
  } catch (error: any) {
    console.error('获取备份列表失败:', error)
    ElMessage.error(error.message || '获取备份列表失败')
  } finally {
    backupsLoading.value = false
  }
}

// 创建备份
const createBackup = async () => {
  try {
    await createBackupApi()
    ElMessage.success('备份创建成功')
    fetchBackups()
  } catch (error: any) {
    console.error('创建备份失败:', error)
    ElMessage.error(error.message || '创建备份失败')
  }
}

// 下载备份
const downloadBackup = async (backup: any) => {
  try {
    await downloadBackupApi(backup.id)
    ElMessage.success('备份下载成功')
  } catch (error: any) {
    console.error('下载备份失败:', error)
    ElMessage.error(error.message || '下载失败')
  }
}

// 删除备份
const deleteBackup = async (backup: any) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除备份文件 "${backup.filename}" 吗？此操作不可恢复！`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
    )
    
    await deleteBackupApi(backup.id)
    ElMessage.success('备份删除成功')
    fetchBackups()
    
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除备份失败:', error)
      ElMessage.error(error.message || '删除失败')
    }
  }
}

// 组件挂载时获取数据
onMounted(() => {
  fetchSystemSettings()
})
</script>

<style lang="scss" scoped>
.settings-page {
  .toolbar {
    margin-bottom: 20px;
    
    .toolbar-left {
      h2 {
        margin: 0 0 4px 0;
        font-size: 24px;
        font-weight: 600;
        color: var(--text-primary);
      }
      
      p {
        margin: 0;
        color: var(--text-secondary);
        font-size: 14px;
      }
    }
  }
  
  .settings-menu {
    .menu {
      border: none;
      
      .el-menu-item {
        border-radius: 8px;
        margin-bottom: 4px;
        
        &.is-active {
          background-color: var(--primary-color-light-9);
          color: var(--primary-color);
        }
      }
    }
  }
  
  .settings-content {
    min-height: 600px;
    
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      
      span {
        font-size: 16px;
        font-weight: 600;
        color: var(--text-primary);
      }
      
      .header-actions {
        display: flex;
        gap: 8px;
      }
    }
    
    .settings-form {
      max-width: 600px;
    }
    
    .log-filter {
      margin-bottom: 20px;
      padding: 20px;
      background-color: var(--bg-color-page);
      border-radius: 8px;
    }
    
    .pagination-wrapper {
      display: flex;
      justify-content: center;
      margin-top: 20px;
    }
    
    .system-info {
      .system-actions {
        margin-top: 24px;
        display: flex;
        gap: 12px;
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .settings-page {
    :deep(.el-col) {
      width: 100%;
    }
    
    .settings-menu {
      margin-bottom: 20px;
      
      .menu {
        display: flex;
        overflow-x: auto;
        
        .el-menu-item {
          flex-shrink: 0;
          margin-right: 8px;
        }
      }
    }
    
    .log-filter {
      :deep(.el-form-item) {
        margin-right: 0;
        margin-bottom: 16px;
      }
    }
  }
}
</style>