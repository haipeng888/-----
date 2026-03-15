<template>
  <div class="logs-view">
    <!-- 统计卡片 -->
    <el-row :gutter="16" class="stats-row">
      <el-col :xs="12" :sm="12" :md="6" :lg="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
            <el-icon><Document /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ totalLogs }}</div>
            <div class="stat-label">总日志数</div>
          </div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="12" :md="6" :lg="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%);">
            <el-icon><CirclePlus /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ createCount }}</div>
            <div class="stat-label">新增操作</div>
          </div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="12" :md="6" :lg="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);">
            <el-icon><Edit /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ updateCount }}</div>
            <div class="stat-label">修改操作</div>
          </div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="12" :md="6" :lg="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);">
            <el-icon><Download /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ importHistory.length }}</div>
            <div class="stat-label">导入记录</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 操作日志卡片 -->
    <el-card class="logs-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <div class="header-left">
            <div class="header-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
              <el-icon><List /></el-icon>
            </div>
            <span>操作日志</span>
          </div>
          <el-button type="danger" :icon="Delete" @click="handleClearLogs" plain>
            清空日志
          </el-button>
        </div>
      </template>

      <!-- 筛选条件 -->
      <div class="filter-section">
        <el-row :gutter="16">
          <el-col :xs="12" :sm="6" :md="5">
            <el-select v-model="typeFilter" placeholder="操作类型" clearable class="filter-select">
              <el-option label="新增" value="create">
                <el-tag size="small" type="success" effect="light">新增</el-tag>
              </el-option>
              <el-option label="修改" value="update">
                <el-tag size="small" type="warning" effect="light">修改</el-tag>
              </el-option>
              <el-option label="删除" value="delete">
                <el-tag size="small" type="danger" effect="light">删除</el-tag>
              </el-option>
              <el-option label="导入" value="import">
                <el-tag size="small" type="primary" effect="light">导入</el-tag>
              </el-option>
              <el-option label="导出" value="export">
                <el-tag size="small" type="info" effect="light">导出</el-tag>
              </el-option>
            </el-select>
          </el-col>
          <el-col :xs="24" :sm="12" :md="13">
            <el-input v-model="searchQuery" placeholder="搜索操作内容" clearable class="filter-input">
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6">
            <div class="filter-actions">
              <el-button type="primary" :icon="Search" @click="loadLogs">查询</el-button>
              <el-button :icon="Refresh" @click="resetFilters">重置</el-button>
            </div>
          </el-col>
        </el-row>
      </div>

      <!-- 日志表格 - 桌面端 -->
      <el-table :data="paginatedLogs" class="logs-table desktop-only" v-loading="loading">
        <el-table-column prop="timestamp" label="操作时间" width="170">
          <template #default="{ row }">
            <div class="time-cell">
              <el-icon><Clock /></el-icon>
              <span>{{ formatTime(row.timestamp) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="operator" label="操作人" width="100">
          <template #default="{ row }">
            <div class="operator-cell">
              <el-avatar :size="24" class="operator-avatar">
                {{ row.operator.charAt(0) }}
              </el-avatar>
              <span>{{ row.operator }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="操作类型" width="110">
          <template #default="{ row }">
            <el-tag :type="getTypeTagType(row.type)" effect="light" class="type-tag" size="small">
              {{ getTypeLabel(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="操作描述" min-width="300" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="description-cell">
              <el-icon><Document /></el-icon>
              <span>{{ row.description }}</span>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="filteredLogs.length"
          layout="total, sizes, prev, pager, next, jumper"
          class="custom-pagination"
        />
      </div>

      <el-empty v-if="filteredLogs.length === 0" description="暂无操作日志" class="custom-empty">
        <template #image>
          <el-icon class="empty-icon"><Document /></el-icon>
        </template>
      </el-empty>

      <!-- 移动端卡片列表 -->
      <div class="mobile-card-list mobile-only">
        <div
          v-for="row in paginatedLogs"
          :key="row.id"
          class="mobile-log-card"
        >
          <div class="mobile-log-header">
            <div class="mobile-log-type">
              <el-tag :type="getTypeTagType(row.type)" effect="light" size="small" class="log-type-tag">
                {{ getTypeLabel(row.type) }}
              </el-tag>
            </div>
            <div class="mobile-log-time">
              <el-icon><Clock /></el-icon>
              <span>{{ formatTime(row.timestamp) }}</span>
            </div>
          </div>

          <div class="mobile-log-body">
            <div class="mobile-log-description">
              <el-icon><Document /></el-icon>
              <span>{{ row.description }}</span>
            </div>
            <div class="mobile-log-operator">
              <el-avatar :size="20" class="operator-avatar">
                {{ row.operator.charAt(0) }}
              </el-avatar>
              <span>{{ row.operator }}</span>
            </div>
          </div>
        </div>

        <!-- 移动端分页 -->
        <div class="mobile-pagination">
          <el-pagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :page-sizes="[10, 20, 50]"
            :total="filteredLogs.length"
            layout="prev, pager, next"
            class="custom-pagination"
          />
        </div>

        <!-- 移动端空状态 -->
        <el-empty v-if="filteredLogs.length === 0" description="暂无操作日志" class="custom-empty mobile-empty">
          <template #image>
            <el-icon class="empty-icon"><Document /></el-icon>
          </template>
        </el-empty>
      </div>
    </el-card>

    <!-- 导入历史卡片 -->
    <el-card class="import-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <div class="header-left">
            <div class="header-icon" style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);">
              <el-icon><Download /></el-icon>
            </div>
            <span>导入历史</span>
          </div>
          <el-button type="danger" :icon="Delete" @click="handleClearImportHistory" plain>
            清空历史
          </el-button>
        </div>
      </template>

      <el-table :data="importHistory" class="import-table" v-if="importHistory.length > 0">
        <el-table-column prop="timestamp" label="导入时间" width="170">
          <template #default="{ row }">
            <div class="time-cell">
              <el-icon><Clock /></el-icon>
              <span>{{ formatTime(row.timestamp) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="operator" label="操作人" width="100">
          <template #default="{ row }">
            <div class="operator-cell">
              <el-avatar :size="24" class="operator-avatar">
                {{ row.operator.charAt(0) }}
              </el-avatar>
              <span>{{ row.operator }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="fileName" label="文件名" min-width="250" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="filename-cell">
              <el-icon><Document /></el-icon>
              <span>{{ row.fileName }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="导入数据" width="180">
          <template #default="{ row }">
            <div class="import-stats">
              <div class="import-stat">
                <span class="stat-label">原料</span>
                <span class="stat-value">{{ row.materialCount }}</span>
              </div>
              <div class="import-stat">
                <span class="stat-label">产品</span>
                <span class="stat-value">{{ row.productCount }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="importMode" label="导入模式" width="120">
          <template #default="{ row }">
            <el-tag size="small" :type="getImportModeType(row.importMode)" effect="light">
              {{ getImportModeLabel(row.importMode) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusTagType(row.status)" effect="light" class="status-tag">
              <el-icon v-if="row.status === 'success'"><CircleCheck /></el-icon>
              <el-icon v-else-if="row.status === 'partial'"><Warning /></el-icon>
              <el-icon v-else><CircleClose /></el-icon>
              {{ getStatusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-else description="暂无导入历史" class="custom-empty">
        <template #image>
          <el-icon class="empty-icon"><Download /></el-icon>
        </template>
      </el-empty>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import {
  Search,
  Delete,
  Document,
  Clock,
  CirclePlus,
  Edit,
  Download,
  Upload,
  List,
  CircleCheck,
  CircleClose,
  Warning,
  Refresh,
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useOperationLogsStore } from '@/stores/operationLogs'
import type { OperationType, TargetType } from '@/types/operation'

const operationLogsStore = useOperationLogsStore()

const loading = ref(false)
const typeFilter = ref('')
const targetFilter = ref('')
const searchQuery = ref('')
const currentPage = ref(1)
const pageSize = ref(20)
const totalLogs = ref(0)

// 页面加载时从后端获取数据
onMounted(async () => {
  await loadLogs()
  await operationLogsStore.loadImportHistoryFromBackend()
})

// 加载日志数据
const loadLogs = async () => {
  loading.value = true
  try {
    const result = await operationLogsStore.loadLogsFromBackend({
      type: typeFilter.value || undefined,
      targetType: targetFilter.value || undefined,
      keyword: searchQuery.value || undefined,
      page: currentPage.value,
      pageSize: pageSize.value
    })
    if (result) {
      totalLogs.value = result.total
    }
  } catch (error) {
    ElMessage.error('加载日志失败')
  } finally {
    loading.value = false
  }
}

// 重置筛选
const resetFilters = () => {
  typeFilter.value = ''
  targetFilter.value = ''
  searchQuery.value = ''
  currentPage.value = 1
  loadLogs()
}

// 筛选后的日志
const filteredLogs = computed(() => {
  let result = [...operationLogsStore.operationLogs]
  
  if (typeFilter.value) {
    result = result.filter(log => log.type === typeFilter.value)
  }
  
  if (targetFilter.value) {
    result = result.filter(log => log.targetType === targetFilter.value)
  }
  
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(log => 
      log.description.toLowerCase().includes(query) ||
      log.operator.toLowerCase().includes(query)
    )
  }
  
  return result.sort((a, b) => b.timestamp - a.timestamp)
})

// 分页后的日志
const paginatedLogs = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredLogs.value.slice(start, end)
})

// 统计新增操作数量
const createCount = computed(() => {
  return operationLogsStore.operationLogs.filter(log => log.type === 'create').length
})

// 统计修改操作数量
const updateCount = computed(() => {
  return operationLogsStore.operationLogs.filter(log => log.type === 'update').length
})

const importHistory = computed(() => {
  return [...operationLogsStore.importHistory]
    .sort((a, b) => b.timestamp - a.timestamp)
})

const formatTime = (timestamp: number) => {
  return new Date(timestamp).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getTypeTagType = (type: OperationType) => {
  const map: Record<string, string> = {
    create: 'success',
    update: 'warning',
    delete: 'danger',
    import: 'primary',
    export: 'info',
    calculate: 'info'
  }
  return map[type] || 'info'
}

const getTypeLabel = (type: OperationType) => {
  const map: Record<string, string> = {
    create: '新增',
    update: '修改',
    delete: '删除',
    import: '导入',
    export: '导出',
    calculate: '计算'
  }
  return map[type] || type
}

const getTargetLabel = (target: TargetType) => {
  const map: Record<string, string> = {
    material: '原料',
    product: '产品',
    douyin: '抖音套餐',
    system: '系统'
  }
  return map[target] || target
}

const getTargetTagType = (target: TargetType) => {
  const map: Record<string, string> = {
    material: 'primary',
    product: 'success',
    douyin: 'danger',
    system: 'info'
  }
  return map[target] || 'info'
}

const getImportModeLabel = (mode: string) => {
  const map: Record<string, string> = {
    overwrite: '覆盖',
    skip: '跳过',
    merge: '合并'
  }
  return map[mode] || mode
}

const getImportModeType = (mode: string) => {
  const map: Record<string, string> = {
    overwrite: 'danger',
    skip: 'info',
    merge: 'warning'
  }
  return map[mode] || 'info'
}

const getStatusTagType = (status: string) => {
  const map: Record<string, string> = {
    success: 'success',
    partial: 'warning',
    failed: 'danger'
  }
  return map[status] || 'info'
}

const getStatusLabel = (status: string) => {
  const map: Record<string, string> = {
    success: '成功',
    partial: '部分成功',
    failed: '失败'
  }
  return map[status] || status
}

const handleClearLogs = async () => {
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
    operationLogsStore.clearLogs()
    ElMessage.success('日志已清空')
  } catch {
    // 用户取消
  }
}

const handleClearImportHistory = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要清空所有导入历史吗？此操作不可恢复！',
      '确认清空',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
    )
    operationLogsStore.clearImportHistory()
    ElMessage.success('导入历史已清空')
  } catch {
    // 用户取消
  }
}
</script>

<style scoped>
.logs-view {
  padding: 24px;
}

/* 统计卡片 */
.stats-row {
  margin-bottom: 24px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: white;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 24px;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 13px;
  color: #64748b;
}

/* 卡片头部 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 600;
  color: #1e293b;
}

.header-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 18px;
}

/* 日志卡片 */
.logs-card {
  margin-bottom: 24px;
}

/* 筛选区域 */
.filter-section {
  padding: 20px;
  background: #f8fafc;
  border-radius: 12px;
  margin-bottom: 20px;
}

.filter-select,
.filter-input {
  width: 100%;
}

.filter-actions {
  display: flex;
  gap: 8px;
}

/* 表格样式 */
.logs-table,
.import-table {
  border-radius: 8px;
  overflow: hidden;
}

/* 时间单元格 */
.time-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #64748b;
  font-size: 13px;
}

.time-cell .el-icon {
  color: #94a3b8;
}

/* 操作人单元格 */
.operator-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.operator-avatar {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 12px;
  font-weight: 600;
}

/* 类型标签 */
.type-tag {
  display: inline-flex !important;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 8px;
  font-size: 12px;
  white-space: nowrap;
}

/* 操作对象标签 */
.target-tag {
  display: inline-flex !important;
  align-items: center;
  height: 24px;
  padding: 0 8px;
  font-size: 12px;
  white-space: nowrap;
}

/* 描述单元格 */
.description-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #1e293b;
}

.description-cell .el-icon {
  color: #94a3b8;
  flex-shrink: 0;
}

/* 文件名单元格 */
.filename-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #1e293b;
}

.filename-cell .el-icon {
  color: #3b82f6;
  flex-shrink: 0;
}

/* 导入统计 */
.import-stats {
  display: flex;
  gap: 16px;
}

.import-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.import-stat .stat-label {
  font-size: 12px;
  color: #64748b;
}

.import-stat .stat-value {
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
}

/* 状态标签 */
.status-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

/* 分页 */
.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  padding-top: 20px;
  border-top: 1px solid #e2e8f0;
  margin-top: 20px;
}

.custom-pagination {
  justify-content: flex-end;
}

/* 导入卡片 */
.import-card {
  margin-bottom: 24px;
}

/* 空状态 */
.custom-empty {
  padding: 60px 0;
}

.custom-empty .empty-icon {
  font-size: 64px;
  color: #cbd5e1;
  margin-bottom: 16px;
}

/* 响应式 - 平板 */
@media (max-width: 1200px) {
  .logs-view {
    padding: 20px;
  }

  .stats-row .el-col {
    margin-bottom: 16px;
  }

  .log-detail-dialog :deep(.el-dialog) {
    width: 90% !important;
    max-width: 700px;
  }
}

/* 响应式 - 手机 */
@media (max-width: 768px) {
  .logs-view {
    padding: 12px;
  }

  .page-header {
    margin-bottom: 16px;
  }

  .page-title {
    font-size: 20px;
  }

  .stats-row {
    margin-bottom: 12px;
  }

  .stats-row .el-col {
    margin-bottom: 8px;
  }

  .stat-card {
    padding: 12px;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 8px;
  }

  .stat-icon {
    width: 36px;
    height: 36px;
  }

  .stat-icon .el-icon {
    font-size: 18px;
  }

  .stat-content {
    align-items: center;
  }

  .stat-value {
    font-size: 18px;
  }

  .stat-label {
    font-size: 11px;
  }

  .logs-card {
    margin-bottom: 16px;
  }

  .logs-card :deep(.el-card__body) {
    padding: 12px;
  }

  .card-header {
    flex-wrap: wrap;
    gap: 10px;
  }

  .filter-section {
    margin-bottom: 12px;
  }

  .filter-section .el-row {
    margin: 0 !important;
  }

  .filter-section .el-col {
    padding: 4px !important;
  }

  .filter-input,
  .filter-select {
    margin-bottom: 0;
    width: 100%;
  }

  .filter-actions {
    justify-content: stretch;
    margin-top: 8px;
    flex-wrap: nowrap;
    gap: 8px;
  }

  .filter-actions .el-button {
    flex: 1;
    padding: 10px 16px;
  }

  .table-card {
    margin-bottom: 16px;
  }

  .table-card :deep(.el-card__body) {
    padding: 12px;
  }

  .table-card :deep(.el-table) {
    font-size: 13px;
  }

  .table-card :deep(.el-table th) {
    padding: 10px 8px;
    font-size: 12px;
  }

  .table-card :deep(.el-table td) {
    padding: 10px 8px;
  }

  .log-content-cell {
    max-width: 150px;
  }

  .pagination-wrapper {
    padding-top: 16px;
    margin-top: 16px;
  }

  .pagination-wrapper :deep(.el-pagination) {
    justify-content: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  .import-stats {
    flex-direction: column;
    gap: 8px;
  }

  /* 移动端显示控制 */
  .desktop-only {
    display: none !important;
  }

  .mobile-only {
    display: block !important;
  }

  /* 移动端卡片列表 */
  .mobile-card-list {
    display: block;
    padding: 0 4px;
  }

  .mobile-log-card {
    background: white;
    border-radius: var(--radius-md);
    padding: 12px;
    margin-bottom: 8px;
    box-shadow: var(--shadow-sm);
    border: 1px solid var(--slate-200);
    transition: all 0.2s ease;
  }

  .mobile-log-card:active {
    transform: scale(0.98);
    background: var(--slate-50);
  }

  .mobile-log-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    gap: 8px;
  }

  .mobile-log-type {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .mobile-log-target {
    font-size: 11px;
    color: var(--slate-500);
    background: var(--slate-100);
    padding: 2px 6px;
    border-radius: 4px;
  }

  .mobile-log-time {
    font-size: 11px;
    color: var(--slate-400);
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .mobile-log-body {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .mobile-log-description {
    font-size: 13px;
    color: var(--slate-700);
    line-height: 1.5;
    word-break: break-all;
  }

  .mobile-log-operator {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--slate-500);
  }

  .mobile-pagination {
    padding: 16px 0;
    display: flex;
    justify-content: center;
  }

  .mobile-empty {
    padding: 40px 0;
  }

  /* 对话框移动端优化 */
  .log-detail-dialog :deep(.el-dialog) {
    width: 95% !important;
    max-width: none;
    margin: 10px auto;
  }

  .log-detail-dialog :deep(.el-dialog__body) {
    padding: 16px;
    max-height: calc(80vh - 120px);
    overflow-y: auto;
  }

  .detail-section {
    padding: 12px;
  }

  .detail-section-title {
    font-size: 14px;
  }

  .detail-grid {
    gap: 8px;
  }

  .detail-item {
    padding: 8px 0;
  }

  .detail-label {
    font-size: 12px;
  }

  .detail-value {
    font-size: 13px;
  }
}

/* 响应式 - 小屏手机 */
@media (max-width: 480px) {
  .logs-view {
    padding: 8px;
  }

  .page-title {
    font-size: 18px;
  }

  .stats-row {
    margin-bottom: 8px;
  }

  .stats-row .el-col {
    margin-bottom: 6px;
    padding: 3px !important;
  }

  .stat-card {
    padding: 10px 8px;
    gap: 6px;
  }

  .stat-icon {
    width: 32px;
    height: 32px;
  }

  .stat-icon .el-icon {
    font-size: 16px;
  }

  .stat-value {
    font-size: 16px;
  }

  .stat-label {
    font-size: 10px;
  }

  .logs-card :deep(.el-card__body) {
    padding: 8px;
  }

  .filter-section .el-col {
    padding: 3px !important;
  }

  .filter-actions {
    gap: 6px;
  }

  .mobile-log-card {
    padding: 10px;
    margin-bottom: 6px;
  }

  .mobile-log-header {
    margin-bottom: 6px;
  }

  .mobile-log-description {
    font-size: 12px;
  }

  .mobile-log-operator {
    font-size: 11px;
  }

  .mobile-pagination {
    padding: 12px 0;
  }

  .stat-value {
    font-size: 20px;
  }

  .stat-label {
    font-size: 11px;
  }

  .filter-actions {
    flex-wrap: wrap;
  }

  .filter-actions .el-button {
    min-width: calc(50% - 4px);
  }

  .table-card :deep(.el-table) {
    font-size: 12px;
  }

  .log-type-tag {
    font-size: 11px;
  }
}
</style>
