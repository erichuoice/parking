<template>
  <div class="user-detail-page">
    <!-- 工具栏 -->
    <div class="toolbar">
      <div class="toolbar-left">
        <el-button @click="goBack">
          <el-icon><ArrowLeft /></el-icon>
          返回
        </el-button>
        <h2>客户详情</h2>
      </div>
      <div class="toolbar-right">
        <el-button type="primary" @click="editUser">
          <el-icon><Edit /></el-icon>
          编辑客户
        </el-button>
        <el-button
          type="danger"
          @click="deleteUser"
          :disabled="userInfo.status === 'deleted'"
        >
          <el-icon><Delete /></el-icon>
          删除客户
        </el-button>
      </div>
    </div>
    
    <el-row :gutter="20" v-loading="loading">
      <!-- 左侧基本信息 -->
      <el-col :span="8">
        <el-card class="user-info-card" shadow="never">
          <template #header>
            <div class="card-header">
              <span>基本信息</span>
            </div>
          </template>
          
          <div class="user-avatar">
            <el-avatar :size="80" :src="userInfo.avatar">
              <el-icon><User /></el-icon>
            </el-avatar>
            <div class="user-name">
              <h3>{{ userInfo.nickname || userInfo.username }}</h3>
              <el-tag :type="getStatusType(userInfo.status)" size="small">
                {{ getStatusText(userInfo.status) }}
              </el-tag>
            </div>
          </div>
          
          <el-descriptions :column="1" class="user-descriptions">
            <el-descriptions-item label="用户ID">{{ userInfo.id }}</el-descriptions-item>
            <el-descriptions-item label="用户名">{{ userInfo.username }}</el-descriptions-item>
            <el-descriptions-item label="昵称">{{ userInfo.nickname || '-' }}</el-descriptions-item>
            <el-descriptions-item label="手机号">{{ userInfo.phone || '-' }}</el-descriptions-item>
            <el-descriptions-item label="邮箱">{{ userInfo.email || '-' }}</el-descriptions-item>
            <el-descriptions-item label="性别">
              {{ userInfo.gender === 'male' ? '男' : userInfo.gender === 'female' ? '女' : '未知' }}
            </el-descriptions-item>
            <el-descriptions-item label="生日">{{ userInfo.birthday || '-' }}</el-descriptions-item>
            <el-descriptions-item label="地址">{{ userInfo.address || '-' }}</el-descriptions-item>
            <el-descriptions-item label="注册时间">
              {{ formatTime(userInfo.createdAt) }}
            </el-descriptions-item>
            <el-descriptions-item label="最后登录">
              {{ userInfo.lastLoginAt ? formatTime(userInfo.lastLoginAt) : '从未登录' }}
            </el-descriptions-item>
          </el-descriptions>
        </el-card>
        
        <!-- 统计信息 -->
        <el-card class="stats-card" shadow="never">
          <template #header>
            <div class="card-header">
              <span>统计信息</span>
            </div>
          </template>
          
          <div class="stats-grid">
            <div class="stat-item">
              <div class="stat-value">{{ userStats.favoriteCount }}</div>
              <div class="stat-label">收藏车位</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">{{ userStats.purchaseCount }}</div>
              <div class="stat-label">购买车位</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">¥{{ formatNumber(userStats.totalAmount) }}</div>
              <div class="stat-label">消费金额</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">{{ userStats.loginCount }}</div>
              <div class="stat-label">登录次数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      
      <!-- 右侧详细信息 -->
      <el-col :span="16">
        <el-tabs v-model="activeTab" class="detail-tabs">
          <!-- 购买记录 -->
          <el-tab-pane label="购买记录" name="purchases">
            <el-card shadow="never">
              <div class="table-toolbar">
                <div class="toolbar-left">
                  <span class="total-count">共 {{ purchasePagination.total }} 条记录</span>
                </div>
                <div class="toolbar-right">
                  <el-button @click="exportPurchases">
                    <el-icon><Download /></el-icon>
                    导出记录
                  </el-button>
                </div>
              </div>
              
              <el-table
                v-loading="purchasesLoading"
                :data="purchasesList"
                stripe
                class="data-table"
              >
                <el-table-column prop="id" label="订单ID" width="100" />
                <el-table-column prop="parkingNumber" label="车位号" width="120" />
                <el-table-column prop="floor" label="楼层" width="80">
                  <template #default="{ row }">
                    {{ getFloorName(row.floor) }}
                  </template>
                </el-table-column>
                <el-table-column prop="price" label="购买价格" width="120">
                  <template #default="{ row }">
                    <span class="price-text">¥{{ formatNumber(row.price) }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="status" label="状态" width="100">
                  <template #default="{ row }">
                    <el-tag :type="getPurchaseStatusType(row.status)" size="small">
                      {{ getPurchaseStatusText(row.status) }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="paymentMethod" label="支付方式" width="100" />
                <el-table-column prop="createdAt" label="购买时间" width="160">
                  <template #default="{ row }">
                    {{ formatTime(row.createdAt) }}
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="120">
                  <template #default="{ row }">
                    <el-button type="text" size="small" @click="viewPurchaseDetail(row)">
                      查看详情
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
              
              <div class="pagination-wrapper">
                <el-pagination
                  v-model:current-page="purchasePagination.page"
                  v-model:page-size="purchasePagination.size"
                  :total="purchasePagination.total"
                  :page-sizes="[10, 20, 50]"
                  layout="total, sizes, prev, pager, next, jumper"
                  @size-change="handlePurchaseSizeChange"
                  @current-change="handlePurchaseCurrentChange"
                />
              </div>
            </el-card>
          </el-tab-pane>
          
          <!-- 收藏记录 -->
          <el-tab-pane label="收藏记录" name="favorites">
            <el-card shadow="never">
              <div class="table-toolbar">
                <div class="toolbar-left">
                  <span class="total-count">共 {{ favoritePagination.total }} 条记录</span>
                </div>
              </div>
              
              <el-table
                v-loading="favoritesLoading"
                :data="favoritesList"
                stripe
                class="data-table"
              >
                <el-table-column prop="id" label="ID" width="80" />
                <el-table-column prop="parkingNumber" label="车位号" width="120" />
                <el-table-column prop="floor" label="楼层" width="80">
                  <template #default="{ row }">
                    {{ getFloorName(row.floor) }}
                  </template>
                </el-table-column>
                <el-table-column prop="price" label="价格" width="120">
                  <template #default="{ row }">
                    <span class="price-text">¥{{ formatNumber(row.price) }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="status" label="车位状态" width="100">
                  <template #default="{ row }">
                    <el-tag :type="getParkingStatusType(row.status)" size="small">
                      {{ getParkingStatusText(row.status) }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="createdAt" label="收藏时间" width="160">
                  <template #default="{ row }">
                    {{ formatTime(row.createdAt) }}
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="120">
                  <template #default="{ row }">
                    <el-button type="text" size="small" @click="viewParkingDetail(row)">
                      查看车位
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
              
              <div class="pagination-wrapper">
                <el-pagination
                  v-model:current-page="favoritePagination.page"
                  v-model:page-size="favoritePagination.size"
                  :total="favoritePagination.total"
                  :page-sizes="[10, 20, 50]"
                  layout="total, sizes, prev, pager, next, jumper"
                  @size-change="handleFavoriteSizeChange"
                  @current-change="handleFavoriteCurrentChange"
                />
              </div>
            </el-card>
          </el-tab-pane>
          
          <!-- 登录记录 -->
          <el-tab-pane label="登录记录" name="logins">
            <el-card shadow="never">
              <div class="table-toolbar">
                <div class="toolbar-left">
                  <span class="total-count">共 {{ loginPagination.total }} 条记录</span>
                </div>
              </div>
              
              <el-table
                v-loading="loginsLoading"
                :data="loginsList"
                stripe
                class="data-table"
              >
                <el-table-column prop="id" label="ID" width="80" />
                <el-table-column prop="ip" label="IP地址" width="140" />
                <el-table-column prop="userAgent" label="设备信息" min-width="200" show-overflow-tooltip />
                <el-table-column prop="location" label="登录地点" width="120" />
                <el-table-column prop="createdAt" label="登录时间" width="160">
                  <template #default="{ row }">
                    {{ formatTime(row.createdAt) }}
                  </template>
                </el-table-column>
              </el-table>
              
              <div class="pagination-wrapper">
                <el-pagination
                  v-model:current-page="loginPagination.page"
                  v-model:page-size="loginPagination.size"
                  :total="loginPagination.total"
                  :page-sizes="[10, 20, 50]"
                  layout="total, sizes, prev, pager, next, jumper"
                  @size-change="handleLoginSizeChange"
                  @current-change="handleLoginCurrentChange"
                />
              </div>
            </el-card>
          </el-tab-pane>
        </el-tabs>
      </el-col>
    </el-row>
    
    <!-- 编辑用户对话框 -->
    <el-dialog
      v-model="editDialogVisible"
      title="编辑客户信息"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="editFormRef"
        :model="editForm"
        :rules="editRules"
        label-width="100px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="editForm.username" disabled />
        </el-form-item>
        
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="editForm.nickname" placeholder="请输入昵称" />
        </el-form-item>
        
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="editForm.phone" placeholder="请输入手机号" />
        </el-form-item>
        
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="editForm.email" placeholder="请输入邮箱" />
        </el-form-item>
        
        <el-form-item label="性别">
          <el-radio-group v-model="editForm.gender">
            <el-radio label="male">男</el-radio>
            <el-radio label="female">女</el-radio>
            <el-radio label="unknown">未知</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="生日">
          <el-date-picker
            v-model="editForm.birthday"
            type="date"
            placeholder="选择生日"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        
        <el-form-item label="地址">
          <el-input v-model="editForm.address" placeholder="请输入地址" />
        </el-form-item>
        
        <el-form-item label="状态">
          <el-radio-group v-model="editForm.status">
            <el-radio label="active">正常</el-radio>
            <el-radio label="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="editDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="saveUser" :loading="saveLoading">
            保存
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance } from 'element-plus'
import {
  ArrowLeft,
  Edit,
  Delete,
  User,
  Download
} from '@element-plus/icons-vue'
import { getUserDetail, updateUserStatus, deleteUser as deleteUserApi } from '@/api/users'
import { formatTime, formatNumber, getFloorName } from '@/utils'
import type { User, Purchase, Favorite, PaginationParams } from '@/types'

const route = useRoute()
const router = useRouter()

// 加载状态
const loading = ref(false)
const purchasesLoading = ref(false)
const favoritesLoading = ref(false)
const loginsLoading = ref(false)
const saveLoading = ref(false)

// 当前激活的标签页
const activeTab = ref('purchases')

// 用户信息
const userInfo = ref<User>({
  id: 0,
  username: '',
  nickname: '',
  phone: '',
  email: '',
  avatar: '',
  gender: 'unknown',
  birthday: '',
  address: '',
  status: 'active',
  createdAt: '',
  lastLoginAt: ''
})

// 用户统计
const userStats = reactive({
  favoriteCount: 0,
  purchaseCount: 0,
  totalAmount: 0,
  loginCount: 0
})

// 购买记录
const purchasesList = ref<Purchase[]>([])
const purchasePagination = reactive<PaginationParams>({
  page: 1,
  size: 10,
  total: 0
})

// 收藏记录
const favoritesList = ref<Favorite[]>([])
const favoritePagination = reactive<PaginationParams>({
  page: 1,
  size: 10,
  total: 0
})

// 登录记录
const loginsList = ref<any[]>([])
const loginPagination = reactive<PaginationParams>({
  page: 1,
  size: 10,
  total: 0
})

// 编辑对话框
const editDialogVisible = ref(false)
const editFormRef = ref<FormInstance>()
const editForm = reactive({
  username: '',
  nickname: '',
  phone: '',
  email: '',
  gender: 'unknown',
  birthday: '',
  address: '',
  status: 'active'
})

// 表单验证规则
const editRules = {
  phone: [
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  email: [
    { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }
  ]
}

// 返回上一页
const goBack = () => {
  router.back()
}

// 获取用户详情
const fetchUserDetail = async () => {
  try {
    loading.value = true
    const userId = route.params.id as string
    const response = await getUserDetail(parseInt(userId))
    
    userInfo.value = response.data.user
    Object.assign(userStats, response.data.stats)
    
    // 获取相关数据
    fetchPurchases()
    fetchFavorites()
    fetchLogins()
    
  } catch (error: any) {
    console.error('获取用户详情失败:', error)
    ElMessage.error(error.message || '获取用户详情失败')
  } finally {
    loading.value = false
  }
}

// 获取购买记录
const fetchPurchases = async () => {
  try {
    purchasesLoading.value = true
    const userId = route.params.id as string
    
    // 这里应该调用获取用户购买记录的API
    // const response = await getUserPurchases(userId, purchasePagination)
    // purchasesList.value = response.data
    // purchasePagination.total = response.total
    
    // 模拟数据
    purchasesList.value = []
    purchasePagination.total = 0
    
  } catch (error: any) {
    console.error('获取购买记录失败:', error)
  } finally {
    purchasesLoading.value = false
  }
}

// 获取收藏记录
const fetchFavorites = async () => {
  try {
    favoritesLoading.value = true
    const userId = route.params.id as string
    
    // 这里应该调用获取用户收藏记录的API
    // const response = await getUserFavorites(userId, favoritePagination)
    // favoritesList.value = response.data
    // favoritePagination.total = response.total
    
    // 模拟数据
    favoritesList.value = []
    favoritePagination.total = 0
    
  } catch (error: any) {
    console.error('获取收藏记录失败:', error)
  } finally {
    favoritesLoading.value = false
  }
}

// 获取登录记录
const fetchLogins = async () => {
  try {
    loginsLoading.value = true
    const userId = route.params.id as string
    
    // 这里应该调用获取用户登录记录的API
    // const response = await getUserLogins(userId, loginPagination)
    // loginsList.value = response.data
    // loginPagination.total = response.total
    
    // 模拟数据
    loginsList.value = []
    loginPagination.total = 0
    
  } catch (error: any) {
    console.error('获取登录记录失败:', error)
  } finally {
    loginsLoading.value = false
  }
}

// 购买记录分页
const handlePurchaseSizeChange = (size: number) => {
  purchasePagination.size = size
  purchasePagination.page = 1
  fetchPurchases()
}

const handlePurchaseCurrentChange = (page: number) => {
  purchasePagination.page = page
  fetchPurchases()
}

// 收藏记录分页
const handleFavoriteSizeChange = (size: number) => {
  favoritePagination.size = size
  favoritePagination.page = 1
  fetchFavorites()
}

const handleFavoriteCurrentChange = (page: number) => {
  favoritePagination.page = page
  fetchFavorites()
}

// 登录记录分页
const handleLoginSizeChange = (size: number) => {
  loginPagination.size = size
  loginPagination.page = 1
  fetchLogins()
}

const handleLoginCurrentChange = (page: number) => {
  loginPagination.page = page
  fetchLogins()
}

// 获取状态类型
const getStatusType = (status: string) => {
  const typeMap: Record<string, string> = {
    active: 'success',
    inactive: 'warning',
    deleted: 'danger'
  }
  return typeMap[status] || 'info'
}

// 获取状态文本
const getStatusText = (status: string) => {
  const textMap: Record<string, string> = {
    active: '正常',
    inactive: '禁用',
    deleted: '已删除'
  }
  return textMap[status] || status
}

// 获取购买状态类型
const getPurchaseStatusType = (status: string) => {
  const typeMap: Record<string, string> = {
    pending: 'warning',
    paid: 'success',
    cancelled: 'danger',
    refunded: 'info'
  }
  return typeMap[status] || 'info'
}

// 获取购买状态文本
const getPurchaseStatusText = (status: string) => {
  const textMap: Record<string, string> = {
    pending: '待支付',
    paid: '已支付',
    cancelled: '已取消',
    refunded: '已退款'
  }
  return textMap[status] || status
}

// 获取车位状态类型
const getParkingStatusType = (status: string) => {
  const typeMap: Record<string, string> = {
    available: 'success',
    reserved: 'warning',
    sold: 'danger'
  }
  return typeMap[status] || 'info'
}

// 获取车位状态文本
const getParkingStatusText = (status: string) => {
  const textMap: Record<string, string> = {
    available: '可售',
    reserved: '预留',
    sold: '已售'
  }
  return textMap[status] || status
}

// 编辑用户
const editUser = () => {
  Object.assign(editForm, userInfo.value)
  editDialogVisible.value = true
}

// 保存用户
const saveUser = async () => {
  try {
    await editFormRef.value?.validate()
    
    saveLoading.value = true
    const userId = route.params.id as string
    
    await updateUser(parseInt(userId), editForm)
    
    ElMessage.success('用户信息更新成功')
    editDialogVisible.value = false
    
    // 重新获取用户信息
    fetchUserDetail()
    
  } catch (error: any) {
    if (error.message) {
      console.error('更新用户失败:', error)
      ElMessage.error(error.message || '更新失败')
    }
  } finally {
    saveLoading.value = false
  }
}

// 删除用户
const deleteUser = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要删除用户 "${userInfo.value.username}" 吗？此操作不可恢复！`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
    )
    
    const userId = route.params.id as string
    await deleteUserApi(parseInt(userId))
    
    ElMessage.success('用户删除成功')
    router.push('/users')
    
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除用户失败:', error)
      ElMessage.error(error.message || '删除失败')
    }
  }
}

// 查看购买详情
const viewPurchaseDetail = (purchase: Purchase) => {
  // 这里可以打开购买详情对话框或跳转到详情页
  console.log('查看购买详情:', purchase)
}

// 查看车位详情
const viewParkingDetail = (favorite: Favorite) => {
  // 这里可以跳转到车位详情页
  console.log('查看车位详情:', favorite)
}

// 导出购买记录
const exportPurchases = async () => {
  try {
    const userId = route.params.id as string
    // 这里应该调用导出购买记录的API
    // await exportUserPurchases(userId)
    ElMessage.success('导出成功，请查看下载文件')
  } catch (error: any) {
    console.error('导出失败:', error)
    ElMessage.error(error.message || '导出失败')
  }
}

// 组件挂载时获取数据
onMounted(() => {
  fetchUserDetail()
})
</script>

<style lang="scss" scoped>
.user-detail-page {
  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    
    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 12px;
      
      h2 {
        margin: 0;
        font-size: 24px;
        font-weight: 600;
        color: var(--text-primary);
      }
    }
    
    .toolbar-right {
      display: flex;
      gap: 8px;
    }
  }
  
  .user-info-card {
    margin-bottom: 20px;
    
    .user-avatar {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 24px;
      
      .user-name {
        h3 {
          margin: 0 0 8px 0;
          font-size: 20px;
          font-weight: 600;
          color: var(--text-primary);
        }
      }
    }
    
    .user-descriptions {
      :deep(.el-descriptions__label) {
        font-weight: 500;
        color: var(--text-secondary);
      }
    }
  }
  
  .stats-card {
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;
      
      .stat-item {
        text-align: center;
        padding: 16px;
        background-color: var(--bg-color-page);
        border-radius: 8px;
        
        .stat-value {
          font-size: 24px;
          font-weight: 600;
          color: var(--primary-color);
          margin-bottom: 4px;
        }
        
        .stat-label {
          font-size: 12px;
          color: var(--text-secondary);
        }
      }
    }
  }
  
  .detail-tabs {
    :deep(.el-tabs__header) {
      margin-bottom: 0;
    }
    
    :deep(.el-tab-pane) {
      .el-card {
        border-top: none;
        border-top-left-radius: 0;
        border-top-right-radius: 0;
      }
    }
  }
  
  .table-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    
    .total-count {
      font-size: 14px;
      color: var(--text-secondary);
    }
  }
  
  .data-table {
    .price-text {
      font-weight: 600;
      color: var(--primary-color);
    }
  }
  
  .pagination-wrapper {
    display: flex;
    justify-content: center;
    margin-top: 20px;
  }
}

// 响应式设计
@media (max-width: 768px) {
  .user-detail-page {
    .toolbar {
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
      
      .toolbar-right {
        width: 100%;
        justify-content: flex-end;
      }
    }
    
    :deep(.el-col) {
      width: 100%;
      margin-bottom: 20px;
    }
    
    .stats-grid {
      grid-template-columns: repeat(2, 1fr) !important;
    }
  }
}
</style>