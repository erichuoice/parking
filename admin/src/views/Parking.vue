<template>
  <div class="parking-page">
    <!-- 工具栏 -->
    <div class="toolbar">
      <div class="toolbar-left">
        <h2>车位管理</h2>
        <p>管理系统中的所有车位信息</p>
      </div>
      <div class="toolbar-right">
        <el-button type="success" @click="showCreateDialog">
          <el-icon><Plus /></el-icon>
          新增车位
        </el-button>
        <el-button type="primary" @click="exportParking">
          <el-icon><Download /></el-icon>
          导出数据
        </el-button>
        <el-upload
          ref="uploadRef"
          :show-file-list="false"
          :before-upload="handleImport"
          accept=".xlsx,.xls"
        >
          <el-button type="warning">
            <el-icon><Upload /></el-icon>
            导入数据
          </el-button>
        </el-upload>
      </div>
    </div>
    
    <!-- 统计卡片 -->
    <div class="stats-cards">
      <el-card class="stat-card" shadow="never">
        <div class="stat-content">
          <div class="stat-icon total">
            <el-icon><Grid /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.total }}</div>
            <div class="stat-label">总车位数</div>
          </div>
        </div>
      </el-card>
      
      <el-card class="stat-card" shadow="never">
        <div class="stat-content">
          <div class="stat-icon available">
            <el-icon><CircleCheck /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.available }}</div>
            <div class="stat-label">可售车位</div>
          </div>
        </div>
      </el-card>
      
      <el-card class="stat-card" shadow="never">
        <div class="stat-content">
          <div class="stat-icon sold">
            <el-icon><CircleClose /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.sold }}</div>
            <div class="stat-label">已售车位</div>
          </div>
        </div>
      </el-card>
      
      <el-card class="stat-card" shadow="never">
        <div class="stat-content">
          <div class="stat-icon reserved">
            <el-icon><Clock /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.reserved }}</div>
            <div class="stat-label">预留车位</div>
          </div>
        </div>
      </el-card>
    </div>
    
    <!-- 筛选区域 -->
    <el-card class="filter-card" shadow="never">
      <el-form :model="filterForm" :inline="true" class="filter-form">
        <el-form-item label="车位号">
          <el-input
            v-model="filterForm.number"
            placeholder="请输入车位号"
            clearable
            style="width: 150px"
          />
        </el-form-item>
        
        <el-form-item label="楼层">
          <el-select
            v-model="filterForm.floor"
            placeholder="请选择楼层"
            clearable
            style="width: 120px"
          >
            <el-option label="B1" :value="-1" />
            <el-option label="B2" :value="-2" />
            <el-option label="B3" :value="-3" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="状态">
          <el-select
            v-model="filterForm.status"
            placeholder="请选择状态"
            clearable
            style="width: 120px"
          >
            <el-option label="可售" value="available" />
            <el-option label="已售" value="sold" />
            <el-option label="预留" value="reserved" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="价格范围">
          <el-input
            v-model="filterForm.minPrice"
            placeholder="最低价"
            type="number"
            style="width: 100px"
          />
          <span style="margin: 0 8px">-</span>
          <el-input
            v-model="filterForm.maxPrice"
            placeholder="最高价"
            type="number"
            style="width: 100px"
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
          <span>车位列表</span>
          <el-tag type="info" size="small">共 {{ pagination.total }} 条记录</el-tag>
        </div>
        <div class="table-actions">
          <el-button
            type="warning"
            :disabled="selectedParking.length === 0"
            @click="showBatchPriceDialog"
          >
            <el-icon><Money /></el-icon>
            批量改价
          </el-button>
          <el-button
            type="info"
            :disabled="selectedParking.length === 0"
            @click="showBatchStatusDialog"
          >
            <el-icon><Switch /></el-icon>
            批量状态
          </el-button>
          <el-button
            type="danger"
            :disabled="selectedParking.length === 0"
            @click="handleBatchDelete"
          >
            <el-icon><Delete /></el-icon>
            批量删除
          </el-button>
        </div>
      </div>
      
      <el-table
        v-loading="loading"
        :data="parkingList"
        @selection-change="handleSelectionChange"
        @sort-change="handleSortChange"
        stripe
        style="width: 100%"
      >
        <el-table-column type="selection" width="55" />
        
        <el-table-column prop="id" label="ID" width="80" sortable="custom" />
        
        <el-table-column prop="number" label="车位号" width="120" sortable="custom">
          <template #default="{ row }">
            <div class="parking-number">
              <span class="number">{{ row.number }}</span>
              <el-tag v-if="row.isVip" type="warning" size="small">VIP</el-tag>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="floor" label="楼层" width="80" sortable="custom">
          <template #default="{ row }">
            {{ getFloorName(row.floor) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="area" label="面积" width="100" sortable="custom">
          <template #default="{ row }">
            {{ row.area }}㎡
          </template>
        </el-table-column>
        
        <el-table-column prop="price" label="价格" width="120" sortable="custom">
          <template #default="{ row }">
            <span class="price">{{ formatCurrency(row.price) }}</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getParkingStatusType(row.status)" size="small">
              {{ getParkingStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="position" label="位置" min-width="150">
          <template #default="{ row }">
            <div class="position-info">
              <div>{{ row.position }}</div>
              <div class="coordinates">坐标: ({{ row.x }}, {{ row.y }})</div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="favoriteCount" label="收藏数" width="100" sortable="custom">
          <template #default="{ row }">
            <el-tag type="warning" size="small">{{ row.favoriteCount || 0 }}</el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="viewCount" label="浏览数" width="100" sortable="custom">
          <template #default="{ row }">
            <el-tag type="info" size="small">{{ row.viewCount || 0 }}</el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="createdAt" label="创建时间" width="160" sortable="custom">
          <template #default="{ row }">
            {{ formatTime(row.createdAt) }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="text" size="small" @click="editParking(row)">
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
            <el-button type="text" size="small" @click="viewParking(row)">
              <el-icon><View /></el-icon>
              查看
            </el-button>
            <el-button
              type="text"
              size="small"
              class="text-danger"
              @click="deleteParking(row)"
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
    
    <!-- 新增/编辑车位对话框 -->
    <el-dialog
      v-model="parkingDialogVisible"
      :title="isEdit ? '编辑车位' : '新增车位'"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="parkingFormRef"
        :model="parkingForm"
        :rules="parkingRules"
        label-width="80px"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="车位号" prop="number">
              <el-input v-model="parkingForm.number" placeholder="请输入车位号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="楼层" prop="floor">
              <el-select v-model="parkingForm.floor" placeholder="请选择楼层" style="width: 100%">
                <el-option label="B1" :value="-1" />
                <el-option label="B2" :value="-2" />
                <el-option label="B3" :value="-3" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="面积" prop="area">
              <el-input v-model="parkingForm.area" type="number" placeholder="请输入面积">
                <template #suffix>㎡</template>
              </el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="价格" prop="price">
              <el-input v-model="parkingForm.price" type="number" placeholder="请输入价格">
                <template #suffix>元</template>
              </el-input>
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="状态" prop="status">
              <el-select v-model="parkingForm.status" placeholder="请选择状态" style="width: 100%">
                <el-option label="可售" value="available" />
                <el-option label="已售" value="sold" />
                <el-option label="预留" value="reserved" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="VIP车位">
              <el-switch v-model="parkingForm.isVip" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item label="位置" prop="position">
          <el-input v-model="parkingForm.position" placeholder="请输入位置描述" />
        </el-form-item>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="X坐标" prop="x">
              <el-input v-model="parkingForm.x" type="number" placeholder="X坐标" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="Y坐标" prop="y">
              <el-input v-model="parkingForm.y" type="number" placeholder="Y坐标" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item label="描述">
          <el-input
            v-model="parkingForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入车位描述"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="parkingDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveParking">保存</el-button>
      </template>
    </el-dialog>
    
    <!-- 批量改价对话框 -->
    <el-dialog
      v-model="batchPriceDialogVisible"
      title="批量改价"
      width="400px"
      :close-on-click-modal="false"
    >
      <el-form :model="batchPriceForm" label-width="80px">
        <el-form-item label="新价格">
          <el-input v-model="batchPriceForm.price" type="number" placeholder="请输入新价格">
            <template #suffix>元</template>
          </el-input>
        </el-form-item>
        <el-form-item>
          <el-text type="info" size="small">
            将对选中的 {{ selectedParking.length }} 个车位进行改价
          </el-text>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="batchPriceDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleBatchPrice">确定</el-button>
      </template>
    </el-dialog>
    
    <!-- 批量状态对话框 -->
    <el-dialog
      v-model="batchStatusDialogVisible"
      title="批量状态"
      width="400px"
      :close-on-click-modal="false"
    >
      <el-form :model="batchStatusForm" label-width="80px">
        <el-form-item label="新状态">
          <el-select v-model="batchStatusForm.status" placeholder="请选择状态" style="width: 100%">
            <el-option label="可售" value="available" />
            <el-option label="已售" value="sold" />
            <el-option label="预留" value="reserved" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-text type="info" size="small">
            将对选中的 {{ selectedParking.length }} 个车位修改状态
          </el-text>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="batchStatusDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleBatchStatus">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus,
  Download,
  Upload,
  Search,
  Refresh,
  Delete,
  Edit,
  View,
  Switch,
  Money,
  Grid,
  CircleCheck,
  CircleClose,
  Clock
} from '@element-plus/icons-vue'
import {
  getParkingList,
  createParking,
  updateParking,
  deleteParking as deleteParkingApi,
  batchUpdateParkingPrice,
  batchUpdateParkingStatus,
  batchDeleteParking,
  getParkingStats,
  exportParking as exportParkingApi,
  importParking
} from '@/api/parking'
import { formatTime, formatCurrency, getFloorName, getParkingStatusText, getParkingStatusColor } from '@/utils'
import type { Parking, PaginationParams, FilterParams, SortParams } from '@/types'

// 数据状态
const loading = ref(false)
const parkingList = ref<Parking[]>([])
const selectedParking = ref<Parking[]>([])
const stats = ref({
  total: 0,
  available: 0,
  sold: 0,
  reserved: 0
})

// 对话框状态
const parkingDialogVisible = ref(false)
const batchPriceDialogVisible = ref(false)
const batchStatusDialogVisible = ref(false)
const isEdit = ref(false)

// 表单引用
const parkingFormRef = ref()
const uploadRef = ref()

// 分页参数
const pagination = reactive<PaginationParams>({
  page: 1,
  size: 20,
  total: 0
})

// 筛选参数
const filterForm = reactive<FilterParams>({
  number: '',
  floor: '',
  status: '',
  minPrice: '',
  maxPrice: ''
})

// 排序参数
const sortParams = reactive<SortParams>({
  field: '',
  order: ''
})

// 车位表单
const parkingForm = reactive({
  id: '',
  number: '',
  floor: '',
  area: '',
  price: '',
  status: 'available',
  position: '',
  x: '',
  y: '',
  isVip: false,
  description: ''
})

// 批量操作表单
const batchPriceForm = reactive({
  price: ''
})

const batchStatusForm = reactive({
  status: ''
})

// 表单验证规则
const parkingRules = {
  number: [{ required: true, message: '请输入车位号', trigger: 'blur' }],
  floor: [{ required: true, message: '请选择楼层', trigger: 'change' }],
  area: [{ required: true, message: '请输入面积', trigger: 'blur' }],
  price: [{ required: true, message: '请输入价格', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
  position: [{ required: true, message: '请输入位置', trigger: 'blur' }],
  x: [{ required: true, message: '请输入X坐标', trigger: 'blur' }],
  y: [{ required: true, message: '请输入Y坐标', trigger: 'blur' }]
}

// 获取车位状态类型
const getParkingStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    available: 'success',
    sold: 'danger',
    reserved: 'warning'
  }
  return statusMap[status] || 'info'
}

// 获取统计数据
const fetchStats = async () => {
  try {
    const response = await getParkingStats()
    stats.value = response.data
  } catch (error: any) {
    console.error('获取统计数据失败:', error)
  }
}

// 获取车位列表
const fetchParkingList = async () => {
  try {
    loading.value = true
    
    const params = {
      page: pagination.page,
      size: pagination.size,
      ...filterForm,
      ...sortParams
    }
    
    const response = await getParkingList(params)
    parkingList.value = response.data
    pagination.total = response.total
    
  } catch (error: any) {
    console.error('获取车位列表失败:', error)
    ElMessage.error(error.message || '获取车位列表失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  pagination.page = 1
  fetchParkingList()
}

// 重置
const handleReset = () => {
  Object.assign(filterForm, {
    number: '',
    floor: '',
    status: '',
    minPrice: '',
    maxPrice: ''
  })
  Object.assign(sortParams, {
    field: '',
    order: ''
  })
  pagination.page = 1
  fetchParkingList()
}

// 分页大小变化
const handleSizeChange = (size: number) => {
  pagination.size = size
  pagination.page = 1
  fetchParkingList()
}

// 当前页变化
const handleCurrentChange = (page: number) => {
  pagination.page = page
  fetchParkingList()
}

// 排序变化
const handleSortChange = ({ prop, order }: { prop: string; order: string }) => {
  sortParams.field = prop
  sortParams.order = order === 'ascending' ? 'asc' : order === 'descending' ? 'desc' : ''
  pagination.page = 1
  fetchParkingList()
}

// 选择变化
const handleSelectionChange = (selection: Parking[]) => {
  selectedParking.value = selection
}

// 显示新增对话框
const showCreateDialog = () => {
  isEdit.value = false
  resetParkingForm()
  parkingDialogVisible.value = true
}

// 编辑车位
const editParking = (parking: Parking) => {
  isEdit.value = true
  Object.assign(parkingForm, parking)
  parkingDialogVisible.value = true
}

// 查看车位
const viewParking = (parking: Parking) => {
  // TODO: 实现车位详情查看
  ElMessage.info('查看车位详情功能开发中')
}

// 重置表单
const resetParkingForm = () => {
  Object.assign(parkingForm, {
    id: '',
    number: '',
    floor: '',
    area: '',
    price: '',
    status: 'available',
    position: '',
    x: '',
    y: '',
    isVip: false,
    description: ''
  })
  parkingFormRef.value?.clearValidate()
}

// 保存车位
const handleSaveParking = async () => {
  try {
    await parkingFormRef.value.validate()
    
    const data = { ...parkingForm }
    
    if (isEdit.value) {
      await updateParking(data.id, data)
      ElMessage.success('车位更新成功')
    } else {
      await createParking(data)
      ElMessage.success('车位创建成功')
    }
    
    parkingDialogVisible.value = false
    fetchParkingList()
    fetchStats()
    
  } catch (error: any) {
    if (error.message) {
      ElMessage.error(error.message)
    }
  }
}

// 删除车位
const deleteParking = async (parking: Parking) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除车位 "${parking.number}" 吗？此操作不可恢复！`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
    )
    
    await deleteParkingApi(parking.id)
    ElMessage.success('车位删除成功')
    fetchParkingList()
    fetchStats()
    
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除车位失败:', error)
      ElMessage.error(error.message || '删除失败')
    }
  }
}

// 显示批量改价对话框
const showBatchPriceDialog = () => {
  batchPriceForm.price = ''
  batchPriceDialogVisible.value = true
}

// 批量改价
const handleBatchPrice = async () => {
  if (!batchPriceForm.price) {
    ElMessage.warning('请输入新价格')
    return
  }
  
  try {
    const parkingIds = selectedParking.value.map(p => p.id)
    await batchUpdateParkingPrice(parkingIds, Number(batchPriceForm.price))
    ElMessage.success('批量改价成功')
    batchPriceDialogVisible.value = false
    fetchParkingList()
    
  } catch (error: any) {
    console.error('批量改价失败:', error)
    ElMessage.error(error.message || '批量改价失败')
  }
}

// 显示批量状态对话框
const showBatchStatusDialog = () => {
  batchStatusForm.status = ''
  batchStatusDialogVisible.value = true
}

// 批量状态
const handleBatchStatus = async () => {
  if (!batchStatusForm.status) {
    ElMessage.warning('请选择新状态')
    return
  }
  
  try {
    const parkingIds = selectedParking.value.map(p => p.id)
    await batchUpdateParkingStatus(parkingIds, batchStatusForm.status)
    ElMessage.success('批量状态更新成功')
    batchStatusDialogVisible.value = false
    fetchParkingList()
    fetchStats()
    
  } catch (error: any) {
    console.error('批量状态更新失败:', error)
    ElMessage.error(error.message || '批量状态更新失败')
  }
}

// 批量删除
const handleBatchDelete = async () => {
  if (selectedParking.value.length === 0) {
    ElMessage.warning('请选择要删除的车位')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedParking.value.length} 个车位吗？此操作不可恢复！`,
      '确认批量删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
    )
    
    const parkingIds = selectedParking.value.map(p => p.id)
    await batchDeleteParking(parkingIds)
    ElMessage.success('批量删除成功')
    fetchParkingList()
    fetchStats()
    
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('批量删除失败:', error)
      ElMessage.error(error.message || '批量删除失败')
    }
  }
}

// 导出车位数据
const exportParking = async () => {
  try {
    const params = {
      ...filterForm,
      ...sortParams
    }
    
    await exportParkingApi(params)
    ElMessage.success('导出成功，请查看下载文件')
    
  } catch (error: any) {
    console.error('导出失败:', error)
    ElMessage.error(error.message || '导出失败')
  }
}

// 导入车位数据
const handleImport = async (file: File) => {
  try {
    await importParking(file)
    ElMessage.success('导入成功')
    fetchParkingList()
    fetchStats()
    
  } catch (error: any) {
    console.error('导入失败:', error)
    ElMessage.error(error.message || '导入失败')
  }
  
  return false // 阻止自动上传
}

// 组件挂载时获取数据
onMounted(() => {
  fetchStats()
  fetchParkingList()
})
</script>

<style lang="scss" scoped>
.parking-page {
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
    
    .toolbar-right {
      display: flex;
      gap: 12px;
    }
  }
  
  .stats-cards {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
    margin-bottom: 20px;
    
    .stat-card {
      .stat-content {
        display: flex;
        align-items: center;
        gap: 16px;
        
        .stat-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          color: white;
          
          &.total {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          }
          
          &.available {
            background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
          }
          
          &.sold {
            background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
          }
          
          &.reserved {
            background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
          }
        }
        
        .stat-info {
          .stat-value {
            font-size: 28px;
            font-weight: 600;
            color: var(--text-primary);
            line-height: 1;
            margin-bottom: 4px;
          }
          
          .stat-label {
            font-size: 14px;
            color: var(--text-secondary);
          }
        }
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
      
      .table-actions {
        display: flex;
        gap: 8px;
      }
    }
    
    .parking-number {
      display: flex;
      align-items: center;
      gap: 8px;
      
      .number {
        font-weight: 600;
        color: var(--text-primary);
      }
    }
    
    .price {
      font-weight: 600;
      color: var(--primary-color);
    }
    
    .position-info {
      .coordinates {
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
}

// 响应式设计
@media (max-width: 1200px) {
  .parking-page {
    .stats-cards {
      grid-template-columns: repeat(2, 1fr);
    }
  }
}

@media (max-width: 768px) {
  .parking-page {
    .toolbar {
      flex-direction: column;
      align-items: flex-start;
      gap: 16px;
      
      .toolbar-right {
        flex-wrap: wrap;
      }
    }
    
    .stats-cards {
      grid-template-columns: 1fr;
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
      
      .table-actions {
        flex-wrap: wrap;
      }
    }
  }
}
</style>