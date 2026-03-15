<template>
  <div class="import-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>Excel配方表导入</span>
        </div>
      </template>

      <!-- 上传区域 -->
      <div class="upload-section">
        <el-upload
          class="excel-uploader"
          drag
          action="#"
          :auto-upload="false"
          :on-change="handleFileChange"
          :show-file-list="false"
          accept=".xlsx,.xls"
        >
          <el-icon class="el-icon--upload"><Upload /></el-icon>
          <div class="el-upload__text">
            拖拽Excel文件到此处，或 <em>点击上传</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">
              支持 .xlsx 和 .xls 格式，文件大小不超过 10MB
            </div>
          </template>
        </el-upload>
      </div>

      <!-- 文件信息 -->
      <div v-if="selectedFile" class="file-info">
        <el-alert
          :title="`已选择文件: ${selectedFile.name}`"
          type="info"
          :closable="false"
          show-icon
        />
        <el-button type="primary" @click="parseFile" :loading="parsing">
          开始解析
        </el-button>
      </div>

      <!-- 解析结果预览 -->
      <div v-if="importResult" class="preview-section">
        <el-divider />
        
        <!-- 统计信息 -->
        <el-row :gutter="20" class="stats-row">
          <el-col :span="8">
            <div class="stat-item">
              <div class="stat-number">{{ importResult.materials.length }}</div>
              <div class="stat-label">原料种类</div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="stat-item">
              <div class="stat-number">{{ importResult.products.length }}</div>
              <div class="stat-label">产品配方</div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="stat-item">
              <div class="stat-number">{{ validationResult.warnings.length }}</div>
              <div class="stat-label">警告信息</div>
            </div>
          </el-col>
        </el-row>

        <!-- 警告信息 -->
        <el-alert
          v-if="validationResult.warnings.length > 0"
          :title="`发现 ${validationResult.warnings.length} 个警告`"
          type="warning"
          :closable="false"
          show-icon
          class="warning-alert"
        >
          <template #default>
            <ul class="warning-list">
              <li v-for="(warning, index) in validationResult.warnings" :key="index">
                {{ warning }}
              </li>
            </ul>
          </template>
        </el-alert>

        <!-- 原料预览 -->
        <div v-if="importResult.materials.length > 0" class="preview-table">
          <h4>原料预览（前5条）</h4>
          <el-table :data="importResult.materials.slice(0, 5)" border size="small">
            <el-table-column prop="id" label="物料编码" width="120" />
            <el-table-column prop="name" label="物料名称" />
            <el-table-column prop="category" label="分类" width="100">
              <template #default="{ row }">
                {{ getCategoryLabel(row.category) }}
              </template>
            </el-table-column>
            <el-table-column prop="purchasePrice" label="价格" width="100">
              <template #default="{ row }">
                <span :class="{ 'text-danger': row.purchasePrice === 0 }">
                  ¥{{ row.purchasePrice }}
                </span>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <!-- 产品预览 -->
        <div v-if="importResult.products.length > 0" class="preview-table">
          <h4>产品预览（前5条）</h4>
          <el-table :data="importResult.products.slice(0, 5)" border size="small">
            <el-table-column prop="id" label="产品ID" width="120" />
            <el-table-column prop="name" label="产品名称" />
            <el-table-column prop="category" label="分类" width="100">
              <template #default="{ row }">
                {{ getProductCategoryLabel(row.category) }}
              </template>
            </el-table-column>
            <el-table-column prop="materials.length" label="配方明细" width="100">
              <template #default="{ row }">
                {{ row.materials.length }} 种原料
              </template>
            </el-table-column>
          </el-table>
        </div>

        <!-- 导入操作 -->
        <div class="import-actions">
          <el-radio-group v-model="importMode" class="import-mode">
            <el-radio label="overwrite">覆盖现有数据</el-radio>
            <el-radio label="skip">跳过重复数据</el-radio>
            <el-radio label="merge">合并数据</el-radio>
          </el-radio-group>
          
          <el-button 
            type="success" 
            size="large" 
            @click="confirmImport"
            :loading="importing"
          >
            确认导入
          </el-button>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Upload } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { importFromExcel, validateImportData } from '@/utils/excelImporter'
import { useMaterialsStore } from '@/stores/materials'
import { useProductsStore } from '@/stores/products'
import { useOperationLogsStore } from '@/stores/operationLogs'
import { importApi } from '@/api'
import type { Material, Product } from '@/types'
import { MATERIAL_CATEGORIES, PRODUCT_CATEGORIES } from '@/types'

const materialsStore = useMaterialsStore()
const productsStore = useProductsStore()
const operationLogsStore = useOperationLogsStore()

// 是否使用后端模式
const USE_BACKEND = import.meta.env.VITE_USE_BACKEND === 'true'

const selectedFile = ref<File | null>(null)
const parsing = ref(false)
const importing = ref(false)
const importResult = ref<{ materials: Material[]; products: Product[]; errors: string[] } | null>(null)
const importMode = ref('overwrite')

const validationResult = computed(() => {
  if (!importResult.value) {
    return { valid: true, warnings: [] }
  }
  return validateImportData(
    importResult.value.materials,
    importResult.value.products,
    materialsStore.materials,
    productsStore.products
  )
})

const handleFileChange = (file: any) => {
  selectedFile.value = file.raw
  importResult.value = null
}

const parseFile = async () => {
  if (!selectedFile.value) {
    ElMessage.warning('请先选择Excel文件')
    return
  }

  parsing.value = true
  try {
    const result = await importFromExcel(selectedFile.value)
    importResult.value = result
    
    if (result.errors.length > 0) {
      ElMessage.error(result.errors.join(', '))
    } else {
      ElMessage.success(`解析成功！发现 ${result.materials.length} 个原料，${result.products.length} 个产品`)
    }
  } catch (error) {
    ElMessage.error('文件解析失败')
  } finally {
    parsing.value = false
  }
}

const confirmImport = async () => {
  if (!importResult.value) return

  try {
    await ElMessageBox.confirm(
      `确定要导入 ${importResult.value.materials.length} 个原料和 ${importResult.value.products.length} 个产品吗？`,
      '确认导入',
      {
        confirmButtonText: '确定导入',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    importing.value = true

    if (USE_BACKEND) {
      // 后端模式：调用API导入
      // 清理原料数据，只保留必要字段
      const cleanMaterials = importResult.value.materials.map(m => ({
        id: m.id,
        name: m.name,
        category: m.category,
        unit: m.unit || 'g',
        purchasePrice: m.purchasePrice || 0,
        yieldRate: m.yieldRate || 100,
        supplier: m.supplier || '',
        remark: m.remark || ''
      }))
      
      // 清理产品数据，只保留必要字段
      const cleanProducts = importResult.value.products.map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        materials: p.materials.map(m => ({
          materialId: m.materialId,
          materialName: m.materialName,
          netQuantity: m.netQuantity,
          grossQuantity: m.grossQuantity,
          isCostReference: m.isCostReference
        })),
        isActive: true
      }))
      
      console.log('导入原料数据:', cleanMaterials)
      console.log('导入产品数据:', cleanProducts)
      
      const res = await importApi.confirmImport({
        materials: cleanMaterials,
        products: cleanProducts,
        mode: importMode.value,
        fileName: selectedFile.value?.name || 'unknown.xlsx'
      })

      if (res.code === 200) {
        ElMessage.success(`导入成功！共导入 ${res.data.imported} 条数据`)
        
        // 重新获取数据
        await Promise.all([
          materialsStore.fetchMaterials(),
          productsStore.fetchProducts()
        ])
        
        // 重置状态
        selectedFile.value = null
        importResult.value = null
      } else {
        ElMessage.error(res.message || '导入失败')
        return
      }
    } else {
      // 本地模式：直接操作Store
      // 根据导入模式处理数据
      if (importMode.value === 'overwrite') {
        // 覆盖模式：直接添加所有数据
        importResult.value.materials.forEach(m => materialsStore.addMaterial(m))
        importResult.value.products.forEach(p => productsStore.addProduct(p))
      } else if (importMode.value === 'skip') {
        // 跳过模式：只添加不重复的数据
        importResult.value.materials.forEach(m => {
          if (!materialsStore.getMaterialById(m.id)) {
            materialsStore.addMaterial(m)
          }
        })
        importResult.value.products.forEach(p => {
          if (!productsStore.getProductById(p.id)) {
            productsStore.addProduct(p)
          }
        })
      } else if (importMode.value === 'merge') {
        // 合并模式：更新现有数据，添加新数据
        importResult.value.materials.forEach(m => {
          if (materialsStore.getMaterialById(m.id)) {
            materialsStore.updateMaterial(m.id, m)
          } else {
            materialsStore.addMaterial(m)
          }
        })
        importResult.value.products.forEach(p => {
          if (productsStore.getProductById(p.id)) {
            productsStore.updateProduct(p.id, p)
          } else {
            productsStore.addProduct(p)
          }
        })
      }

      // 记录导入历史
      if (selectedFile.value && importResult.value) {
        const status = importResult.value.errors.length > 0 ? 'partial' : 'success'
        operationLogsStore.addImportHistory(
          selectedFile.value.name,
          importResult.value.materials.length,
          importResult.value.products.length,
          importMode.value,
          status,
          importResult.value.errors
        )
      }

      ElMessage.success('导入成功！')
      
      // 重置状态
      selectedFile.value = null
      importResult.value = null
    }
  } catch (error) {
    console.error('导入失败:', error)
    ElMessage.error('导入失败: ' + (error instanceof Error ? error.message : '未知错误'))
    return
  } finally {
    importing.value = false
  }
}

const getCategoryLabel = (value: string) => {
  const cat = MATERIAL_CATEGORIES.find(c => c.value === value)
  return cat?.label || value
}

const getProductCategoryLabel = (value: string) => {
  const cat = PRODUCT_CATEGORIES.find(c => c.value === value)
  return cat?.label || value
}
</script>

<style scoped>
.import-page {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.card-header {
  font-weight: 600;
  font-size: 16px;
}

.upload-section {
  margin-bottom: 20px;
}

.excel-uploader {
  width: 100%;
}

.file-info {
  margin-top: 20px;
  display: flex;
  align-items: center;
  gap: 20px;
}

.preview-section {
  margin-top: 20px;
}

.stats-row {
  margin-bottom: 20px;
}

.stat-item {
  text-align: center;
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 8px;
}

.stat-number {
  font-size: 32px;
  font-weight: bold;
  color: #409EFF;
  margin-bottom: 5px;
}

.stat-label {
  font-size: 14px;
  color: #606266;
}

.warning-alert {
  margin-bottom: 20px;
}

.warning-list {
  margin: 10px 0 0 20px;
  padding: 0;
}

.warning-list li {
  margin-bottom: 5px;
  color: #e6a23c;
}

.preview-table {
  margin-bottom: 20px;
}

.preview-table h4 {
  margin-bottom: 10px;
  color: #303133;
}

.text-danger {
  color: #f56c6c;
}

.import-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}

.import-mode {
  margin-right: 20px;
}
</style>
