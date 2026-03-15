<template>
  <div class="settings-page">
    <!-- 统计概览 -->
    <el-row :gutter="16" class="stats-row">
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
            <el-icon><Box /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ materialsStore.materials.length }}</div>
            <div class="stat-label">原料种类</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
            <el-icon><Goods /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ productsStore.products.length }}</div>
            <div class="stat-label">产品配方</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);">
            <el-icon><Calendar /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ lastBackupDate }}</div>
            <div class="stat-label">最后备份</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);">
            <el-icon><InfoFilled /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ APP_VERSION }}</div>
            <div class="stat-label">系统版本</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 设置卡片区域 -->
    <div class="settings-grid">
      <!-- 数据管理 -->
      <el-card class="settings-card">
        <template #header>
          <div class="card-header">
            <div class="header-icon data-icon">
              <el-icon><DataLine /></el-icon>
            </div>
            <div class="header-title-section">
              <span class="header-title-text">数据管理</span>
              <span class="header-subtitle">数据备份和恢复</span>
            </div>
          </div>
        </template>
        
        <div class="setting-list">
          <div class="setting-item">
            <div class="setting-info">
              <div class="setting-icon export-icon">
                <el-icon><Download /></el-icon>
              </div>
              <div class="setting-content">
                <h4>数据备份</h4>
                <p class="description">将所有数据导出为JSON文件，可用于数据备份或迁移</p>
              </div>
            </div>
            <el-button type="primary" class="action-btn" @click="exportData">
              <el-icon><Download /></el-icon>导出数据
            </el-button>
          </div>
          
          <el-divider />
          
          <div class="setting-item">
            <div class="setting-info">
              <div class="setting-icon import-icon">
                <el-icon><Upload /></el-icon>
              </div>
              <div class="setting-content">
                <h4>数据恢复</h4>
                <p class="description">从JSON文件导入数据，将覆盖现有数据</p>
              </div>
            </div>
            <el-upload
              accept=".json"
              :auto-upload="false"
              :on-change="handleFileChange"
              :show-file-list="false"
            >
              <el-button type="warning" class="action-btn warning-btn">
                <el-icon><Upload /></el-icon>导入数据
              </el-button>
            </el-upload>
          </div>
        </div>
      </el-card>
      
      <!-- 系统信息 -->
      <el-card class="settings-card">
        <template #header>
          <div class="card-header">
            <div class="header-icon info-icon">
              <el-icon><InfoFilled /></el-icon>
            </div>
            <div class="header-title-section">
              <span class="header-title-text">系统信息</span>
              <span class="header-subtitle">版本和数据存储详情</span>
            </div>
          </div>
        </template>

        <div class="info-list">
            <div class="info-item">
              <div class="info-label">
                <el-icon><Monitor /></el-icon>
                <span>系统名称</span>
              </div>
              <span class="info-value">不老基成本分析</span>
            </div>
            <div class="info-item">
              <div class="info-label">
                <el-icon><InfoFilled /></el-icon>
                <span>版本号</span>
              </div>
              <el-tag type="success" effect="light" size="small">{{ APP_VERSION }}</el-tag>
            </div>
          </div>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { 
  Download, 
  Upload, 
  Delete, 
  Setting, 
  Box, 
  Goods, 
  Calendar, 
  InfoFilled,
  DataLine,
  Monitor,
  Collection
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useMaterialsStore } from '@/stores/materials'
import { useProductsStore } from '@/stores/products'
import { useDouyinStore } from '@/stores/douyin'

const materialsStore = useMaterialsStore()
const productsStore = useProductsStore()
const douyinStore = useDouyinStore()

// 系统版本号 - 修改这里即可更新版本
const APP_VERSION = 'V1.0.1'

// 最后备份日期
const lastBackupDate = computed(() => {
  const lastBackup = localStorage.getItem('lastBackupDate')
  if (lastBackup) {
    const date = new Date(lastBackup)
    return date.toLocaleDateString('zh-CN')
  }
  return '未备份'
})

// 导出数据
const exportData = () => {
  const data = {
    materials: materialsStore.materials,
    products: productsStore.products,
    douyinPackages: douyinStore.packages,
    douyinImportHistory: douyinStore.importHistory,
    exportTime: new Date().toISOString(),
    version: APP_VERSION
  }

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `不老基毛利工具数据备份_${new Date().toLocaleDateString()}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)

  // 记录最后备份日期
  localStorage.setItem('lastBackupDate', new Date().toISOString())

  ElMessage.success('数据导出成功')
}

// 导入数据
const handleFileChange = (file: any) => {
  const reader = new FileReader()
  reader.onload = async (e) => {
    try {
      const data = JSON.parse(e.target?.result as string)
      
      await ElMessageBox.confirm(
        '导入数据将覆盖现有数据，是否继续？',
        '确认导入',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
      
      if (data.materials) {
        materialsStore.materials = data.materials
      }
      if (data.products) {
        productsStore.products = data.products
      }
      if (data.douyinPackages) {
        douyinStore.packages = data.douyinPackages
      }
      if (data.douyinImportHistory) {
        douyinStore.importHistory = data.douyinImportHistory
      }

      ElMessage.success('数据导入成功')
    } catch (error) {
      ElMessage.error('数据导入失败，请检查文件格式')
    }
  }
  reader.readAsText(file.raw)
}

</script>

<style scoped>
/* 统计卡片 */
.stats-row {
  margin-bottom: 24px;
}

.stat-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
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
  color: #1f2937;
  line-height: 1.2;
}

.stat-label {
  font-size: 13px;
  color: #6b7280;
  margin-top: 2px;
}

/* 设置卡片网格布局 */
.settings-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

/* 设置卡片 */
.settings-card {
  border-radius: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
}

.settings-card :deep(.el-card__header) {
  padding: 20px 24px;
  border-bottom: 1px solid #f3f4f6;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}

.data-icon {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.info-icon {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
}

.header-title-section {
  display: flex;
  flex-direction: column;
}

.header-title-text {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.header-subtitle {
  font-size: 13px;
  color: #6b7280;
  margin-top: 2px;
}

/* 设置列表 */
.setting-list {
  padding: 8px 0;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 0;
}

.setting-item:first-child {
  padding-top: 8px;
}

.setting-item:last-child {
  padding-bottom: 8px;
}

.setting-info {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  flex: 1;
}

.setting-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
}

.export-icon {
  background: #ecfdf5;
  color: #059669;
}

.import-icon {
  background: #fffbeb;
  color: #d97706;
}

.setting-content h4 {
  font-size: 15px;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 6px 0;
}

.description {
  font-size: 13px;
  color: #6b7280;
  margin: 0;
  line-height: 1.5;
}

.action-btn {
  border-radius: 8px;
  padding: 10px 20px;
  font-weight: 500;
}

.warning-btn {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  border: none;
}

.warning-btn:hover {
  background: linear-gradient(135deg, #d97706 0%, #b45309 100%);
}

/* 系统信息卡片 */
.system-info-card {
  margin-top: 20px;
}

.info-list {
  padding: 8px 0;
}

.info-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 0;
  border-bottom: 1px solid #f3f4f6;
}

.info-item:last-child {
  border-bottom: none;
}

.info-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #6b7280;
}

.info-value {
  font-size: 14px;
  font-weight: 500;
  color: #374151;
}

.info-value.highlight {
  color: #667eea;
  font-weight: 600;
}

/* 分隔线 */
:deep(.el-divider) {
  margin: 0;
  border-color: #f3f4f6;
}

/* 响应式 - 平板 */
@media (max-width: 1200px) {
  .settings-view {
    padding: 20px;
  }

  .el-col-6 {
    width: 50%;
    margin-bottom: 16px;
  }

  .settings-card :deep(.el-dialog) {
    width: 90% !important;
    max-width: 600px;
  }
}

/* 响应式 - 手机 */
@media (max-width: 768px) {
  .settings-view {
    padding: 12px;
  }

  .page-header {
    margin-bottom: 16px;
  }

  .page-title {
    font-size: 20px;
  }

  .el-col-12 {
    width: 100%;
    max-width: 100%;
    flex: 0 0 100%;
    margin-bottom: 16px;
    padding: 0 !important;
  }

  .el-col-6 {
    width: 100%;
    max-width: 100%;
    flex: 0 0 100%;
    margin-bottom: 12px;
    padding: 0 !important;
  }

  .settings-card {
    margin-bottom: 16px;
  }

  .settings-card :deep(.el-card__body) {
    padding: 16px;
  }

  .card-title {
    font-size: 16px;
  }

  .setting-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 0;
  }

  .setting-info {
    width: 100%;
  }

  .setting-title {
    font-size: 14px;
  }

  .setting-desc {
    font-size: 12px;
  }

  .action-btn {
    width: 100%;
    padding: 12px 20px;
  }

  .preview-content {
    flex-direction: column;
    gap: 12px;
  }

  .color-picker-wrapper {
    flex-wrap: wrap;
  }

  .data-action-btns {
    flex-direction: column;
    gap: 10px;
  }

  .data-action-btns .el-button {
    width: 100%;
    margin: 0;
  }

  /* 对话框移动端优化 */
  .settings-card :deep(.el-dialog) {
    width: 95% !important;
    max-width: none;
    margin: 10px auto;
  }

  .settings-card :deep(.el-dialog__body) {
    padding: 16px;
    max-height: calc(80vh - 120px);
    overflow-y: auto;
  }

  .about-content {
    padding: 16px;
  }

  .about-logo {
    width: 64px;
    height: 64px;
  }

  .about-title {
    font-size: 20px;
  }

  .about-version {
    font-size: 14px;
  }
}

/* 响应式 - 小屏手机 */
@media (max-width: 480px) {
  .settings-view {
    padding: 8px;
  }

  .page-title {
    font-size: 18px;
  }

  .settings-card :deep(.el-card__body) {
    padding: 12px;
  }

  .card-title {
    font-size: 15px;
  }

  .setting-item {
    padding: 10px 0;
  }

  .setting-title {
    font-size: 13px;
  }

  .setting-desc {
    font-size: 11px;
  }

  .about-content {
    padding: 12px;
  }

  .about-logo {
    width: 56px;
    height: 56px;
  }

  .about-title {
    font-size: 18px;
  }
}
</style>
