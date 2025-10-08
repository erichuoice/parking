<template>
  <div class="users-page">
    <!-- 工具栏 -->
    <div class="toolbar">
      <div class="toolbar-left">
        <h2>客户管理</h2>
        <p>管理系统中的所有客户信息</p>
      </div>
      <div class="toolbar-right">
        <el-button type="primary" @click="exportUsers">
          <el-icon><Download /></el-icon>
          导出数据
        </el-button>
      </div>
    </div>
    
    <!-- 筛选区域 -->
    <el-card class="filter-card" shadow="never">
      <el-form :model="filterForm" :inline="true" class="filter-form">
        <el-form-item label="用户名">
          <el-input
            v-model="filterForm.username"
            placeholder="请输入用户名"
            clearable
            style="width: 200px"
          />
        </el-form-item>
        
        <el-form-item label="手机号">
          <el-input
            v-model="filterForm.phone"
            placeholder="请输入手机号"
            clearable
            style="width: 200px"
          />
        </el-form-item>
        
        <el-form-item label="状态">
          <el-select
            v-model="filterForm.status"
            placeholder="请选择状态"
            clearable
            style="width: 120px"
          >
            <el-option label="正常" value="active" />
            <el-option label="禁用" value="inactive" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="注册时间">
          <el-date-picker
            v-model="filterForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            style="width: 240px"
          />
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="handleReset">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>
    
    <!-- 数据表格 -->
    <el-card class="table-card" shadow="never">
      <div class="table-header">
        <div class="table-title">
          <span>客户列表</span>
          <el-tag type="info" size="small">共 {{ pagination.total }} 条记录</el-tag>
        </div>
        <div class="table-actions">
          <el-button
            type="danger"
            :disabled="selectedUsers.length === 0"
            @click="handleBatchDelete"
          >
            <el-icon><Delete /></el-icon>
            批量删除
          </el-button>
        </div>
      </div>
      
      <el-table
        v-loading="loading"
        :data="userList"
        @selection-change="handleSelectionChange"
        @sort-change="handleSortChange"
        stripe
        style="width: 100%"
      >
        <el-table-column type="selection" width="55" />
        
        <el-table-column prop="id" label="ID" width="80" sortable="custom" />
        
        <el-table-column prop="avatar" label="头像" width="80">
          <template #default="{ row }">
            <el-avatar :size="40" :src="row.avatar">
              <el-icon><UserFilled /></el-icon>
            </el-avatar>
          </template>
        </el-table-column>
        
        <el-table-column prop="username" label="用户名" min-width="120" sortable="custom">
          <template #default="{ row }">
            <div class="user-info">
              <div class="username">{{ row.username }}</div>
              <div class="nickname">{{ row.nickname || '未设置' }}</div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="phone" label="手机号" width="130" />
        
        <el-table-column prop="email" label="邮箱" min-width="180" />
        
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'danger'" size="small">
              {{ row.status === 'active' ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="purchaseCount" label="购买车位" width="100" sortable="custom">
          <template #default="{ row }">
            <el-tag type="primary" size="small">{{ row.purchaseCount || 0 }}</el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="favoriteCount" label="收藏车位" width="100" sortable="custom">
          <template #default="{ row }">
            <el-tag type="warning" size="small">{{ row.favoriteCount || 0 }}</el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="lastLoginAt" label="最后登录" width="160" sortable="custom">
          <template #default="{ row }">
            <span v-if="row.lastLoginAt">{{ formatTime(row.lastLoginAt) }}</span>
            <span v-else class="text-muted">从未登录</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="createdAt" label="注册时间" width="160" sortable="custom">
          <template #default="{ row }">
            {{ formatTime(row.createdAt) }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="text" size="small" @click="viewUser(row)">
              <el-icon><View /></el-icon>
              查看
            </el-button>
            <el-button
              type="text"
              size="small"
              :class="row.status === 'active' ? 'text-warning' : 'text-success'"
              @click="toggleUserStatus(row)"
            >
              <el-icon><Switch /></el-icon>
              {{ row.status === 'active' ? '禁用' : '启用' }}
            </el-button>
            <el-button
              type="text"
              size="small"
              class="text-danger"
              @click="deleteUser(row)"
            >
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.size"
          :total="pagination.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>
    
    <!-- 用户详情对话框 -->
    <el-dialog
      v-model="userDetailVisible"
      :title="`用户详情 - ${currentUser?.username}`"
      width="800px"
      :close-on-click-modal="false"
    >
      <div v-if="currentUser" class="user-detail">
        <div class="detail-section">
          <h4>基本信息</h4>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="用户ID">{{ currentUser.id }}</el-descriptions-item>
            <el-descriptions-item label="用户名">{{ currentUser.username }}</el-descriptions-item>
            <el-descriptions-item label="昵称">{{ currentUser.nickname || '未设置' }}</el-descriptions-item>
            <el-descriptions-item label="手机号">{{ currentUser.phone }}</el-descriptions-item>
            <el-descriptions-item label="邮箱">{{ currentUser.email || '未设置' }}</el-descriptions-item>
            <el-descriptions-item label="状态">
              <el-tag :type="currentUser.status === 'active' ? 'success' : 'danger'">
                {{ currentUser.status === 'active' ? '正常' : '禁用' }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="注册时间">{{ formatTime(currentUser.createdAt) }}</el-descriptions-item>
            <el-descriptions-item label="最后登录">{{ currentUser.lastLoginAt ? formatTime(currentUser.lastLoginAt) : '从未登录' }}</el-descriptions-item>
          </el-descriptions>
        </div>
        
        <div class="detail-section">
          <h4>统计信息</h4>
          <div class="stats-grid">
            <div class="stat-item">
              <div class="stat-value">{{ currentUser.purchaseCount || 0 }}</div>
              <div class="stat-label">购买车位</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">{{ currentUser.favoriteCount || 0 }}</div>
              <div class="stat-label">收藏车位</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">{{ currentUser.loginCount || 0 }}</div>
              <div class="stat-label">登录次数</div>
            </div>
          </div>
        </div>
        
        <div class="detail-section">
          <h4>购买记录</h4>
          <el-table :data="userPurchases" size="small" max-height="200">
            <el-table-column prop="parkingNumber" label="车位号" width="100" />
            <el-table-column prop="floor" label="楼层" width="80">
              <template #default="{ row }">
                {{ getFloorName(row.floor) }}
              </template>
            </el-table-column>
            <el-table-column prop="price" label="价格" width="120">
              <template #default="{ row }">
                {{ formatCurrency(row.price) }}
              </template>
            </el-table-column>
            <el-table-column prop="purchaseTime" label="购买时间" min-width="160">
              <template #default="{ row }">
                {{ formatTime(row.purchaseTime) }}
              </template>
            </el-table-column>
          </el-table>
          <div v-if="userPurchases.length === 0" class="empty-data">
            <el-empty description="暂无购买记录" />
          </div>
        </div>
      </div>
      
      <template #footer>
        <el-button @click="userDetailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Download,
  Search,
  Refresh,
  Delete,
  UserFilled,
  View,
  Switch
} from '@element-plus/icons-vue'
import { getUserList, updateUserStatus, deleteUser as deleteUserApi, batchDeleteUsers, exportUsers as exportUsersApi } from '@/api/users'
import { formatTime, formatCurrency, getFloorName } from '@/utils'
import type { User, PaginationParams, FilterParams, SortParams } from '@/types'

// 数据状态
const loading = ref(false)
const userList = ref<User[]>([])
const selectedUsers = ref<User[]>([])
const userDetailVisible = ref(false)
const currentUser = ref<User | null>(null)
const userPurchases = ref<any[]>([])

// 分页参数
const pagination = reactive<PaginationParams>({
  page: 1,
  size: 20,
  total: 0
})

// 筛选参数
const filterForm = reactive<FilterParams>({
  username: '',
  phone: '',
  status: '',
  dateRange: []
})

// 排序参数
const sortParams = reactive<SortParams>({
  field: '',
  order: ''
})

// 获取用户列表
const fetchUserList = async () => {
  try {
    loading.value = true
    
    const params = {
      page: pagination.page,
      size: pagination.size,
      ...filterForm,
      ...sortParams
    }
    
    // 处理日期范围
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.startDate = filterForm.dateRange[0]
      params.endDate = filterForm.dateRange[1]
    }
    delete params.dateRange
    
    const response = await getUserList(params)
    userList.value = response.data
    pagination.total = response.total
    
  } catch (error: any) {
    console.error('获取用户列表失败:', error)
    ElMessage.error(error.message || '获取用户列表失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  pagination.page = 1
  fetchUserList()
}

// 重置
const handleReset = () => {
  Object.assign(filterForm, {
    username: '',
    phone: '',
    status: '',
    dateRange: []
  })
  Object.assign(sortParams, {
    field: '',
    order: ''
  })
  pagination.page = 1
  fetchUserList()
}

// 分页大小变化
const handleSizeChange = (size: number) => {
  pagination.size = size
  pagination.page = 1
  fetchUserList()
}

// 当前页变化
const handleCurrentChange = (page: number) => {
  pagination.page = page
  fetchUserList()
}

// 排序变化
const handleSortChange = ({ prop, order }: { prop: string; order: string }) => {
  sortParams.field = prop
  sortParams.order = order === 'ascending' ? 'asc' : order === 'descending' ? 'desc' : ''
  pagination.page = 1
  fetchUserList()
}

// 选择变化
const handleSelectionChange = (selection: User[]) => {
  selectedUsers.value = selection
}

// 查看用户详情
const viewUser = async (user: User) => {
  currentUser.value = user
  userDetailVisible.value = true
  
  // TODO: 获取用户购买记录
  userPurchases.value = [
    {
      parkingNumber: 'A001',
      floor: -1,
      price: 150000,
      purchaseTime: '2024-01-15 10:30:00'
    },
    {
      parkingNumber: 'B023',
      floor: -2,
      price: 140000,
      purchaseTime: '2024-02-20 14:20:00'
    }
  ]
}

// 切换用户状态
const toggleUserStatus = async (user: User) => {
  const newStatus = user.status === 'active' ? 'inactive' : 'active'
  const action = newStatus === 'active' ? '启用' : '禁用'
  
  try {
    await ElMessageBox.confirm(
      `确定要${action}用户 "${user.username}" 吗？`,
      '确认操作',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await updateUserStatus(user.id, newStatus)
    user.status = newStatus
    ElMessage.success(`用户${action}成功`)
    
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('更新用户状态失败:', error)
      ElMessage.error(error.message || '操作失败')
    }
  }
}

// 删除用户
const deleteUser = async (user: User) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除用户 "${user.username}" 吗？此操作不可恢复！`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
    )
    
    await deleteUserApi(user.id)
    ElMessage.success('用户删除成功')
    fetchUserList()
    
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除用户失败:', error)
      ElMessage.error(error.message || '删除失败')
    }
  }
}

// 批量删除
const handleBatchDelete = async () => {
  if (selectedUsers.value.length === 0) {
    ElMessage.warning('请选择要删除的用户')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedUsers.value.length} 个用户吗？此操作不可恢复！`,
      '确认批量删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
    )
    
    const userIds = selectedUsers.value.map(user => user.id)
    await batchDeleteUsers(userIds)
    ElMessage.success('批量删除成功')
    fetchUserList()
    
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('批量删除失败:', error)
      ElMessage.error(error.message || '批量删除失败')
    }
  }
}

// 导出用户数据
const exportUsers = async () => {
  try {
    const params = {
      ...filterForm,
      ...sortParams
    }
    
    // 处理日期范围
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.startDate = filterForm.dateRange[0]
      params.endDate = filterForm.dateRange[1]
    }
    delete params.dateRange
    
    await exportUsersApi(params)
    ElMessage.success('导出成功，请查看下载文件')
    
  } catch (error: any) {
    console.error('导出失败:', error)
    ElMessage.error(error.message || '导出失败')
  }
}

// 组件挂载时获取数据
onMounted(() => {
  fetchUserList()
})
</script>

<style lang="scss" scoped>
.users-page {
  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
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
  
  .filter-card {
    margin-bottom: 20px;
    
    .filter-form {
      margin-bottom: 0;
    }
  }
  
  .table-card {
    .table-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      
      .table-title {
        display: flex;
        align-items: center;
        gap: 12px;
        
        span {
          font-size: 16px;
          font-weight: 600;
          color: var(--text-primary);
        }
      }
    }
    
    .user-info {
      .username {
        font-weight: 600;
        color: var(--text-primary);
      }
      
      .nickname {
        font-size: 12px;
        color: var(--text-secondary);
      }
    }
    
    .pagination-wrapper {
      display: flex;
      justify-content: center;
      margin-top: 20px;
    }
  }
  
  .user-detail {
    .detail-section {
      margin-bottom: 24px;
      
      &:last-child {
        margin-bottom: 0;
      }
      
      h4 {
        margin: 0 0 16px 0;
        font-size: 16px;
        font-weight: 600;
        color: var(--text-primary);
        border-bottom: 1px solid var(--border-lighter);
        padding-bottom: 8px;
      }
      
      .stats-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 16px;
        
        .stat-item {
          text-align: center;
          padding: 16px;
          background-color: var(--bg-color-page);
          border-radius: var(--border-radius-base);
          
          .stat-value {
            font-size: 24px;
            font-weight: 600;
            color: var(--primary-color);
            margin-bottom: 4px;
          }
          
          .stat-label {
            font-size: 14px;
            color: var(--text-secondary);
          }
        }
      }
      
      .empty-data {
        padding: 20px 0;
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .users-page {
    .toolbar {
      flex-direction: column;
      align-items: flex-start;
      gap: 16px;
    }
    
    .filter-form {
      :deep(.el-form-item) {
        margin-right: 0;
        margin-bottom: 16px;
      }
    }
    
    .table-header {
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
    }
    
    .user-detail {
      .stats-grid {
        grid-template-columns: 1fr;
      }
    }
  }
}
</style>