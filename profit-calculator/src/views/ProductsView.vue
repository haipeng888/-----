<template>
  <div class="products-page">
    <!-- 操作按钮 -->
    <div class="page-actions">
      <el-button class="action-btn btn-import" size="large" @click="showImportDialog = true">
        <div class="btn-icon-wrapper">
          <el-icon><Upload /></el-icon>
        </div>
        <span class="btn-text">导入配方</span>
      </el-button>
      <el-button class="action-btn btn-add" size="large" @click="handleAdd">
        <div class="btn-icon-wrapper">
          <el-icon><Plus /></el-icon>
        </div>
        <span class="btn-text">新增产品</span>
      </el-button>
      <el-button class="action-btn btn-export" size="large" @click="exportData">
        <div class="btn-icon-wrapper">
          <el-icon><Download /></el-icon>
        </div>
        <span class="btn-text">导出配方</span>
      </el-button>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="16" class="stats-bar">
      <el-col :xs="12" :sm="6">
        <div class="stat-item">
          <div class="stat-icon blue">
            <el-icon><Food /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ productsStore.productList.length }}</span>
            <span class="stat-label">产品总数</span>
          </div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6">
        <div class="stat-item">
          <div class="stat-icon green">
            <el-icon><CircleCheck /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ activeProducts }}</span>
            <span class="stat-label">启用产品</span>
          </div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6">
        <div class="stat-item">
          <div class="stat-icon orange">
            <el-icon><Coin /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">¥{{ avgCost }}</span>
            <span class="stat-label">平均成本</span>
          </div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6">
        <div class="stat-item">
          <div class="stat-icon purple">
            <el-icon><FolderOpened /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ categoryCount }}</span>
            <span class="stat-label">分类数量</span>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 搜索和筛选 -->
    <el-card class="filter-card" shadow="never">
      <el-row :gutter="16" align="middle">
        <el-col :xs="24" :sm="8" :md="6">
          <el-input
            v-model="searchQuery"
            placeholder="搜索产品名称"
            clearable
            class="search-input"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </el-col>
        <el-col :xs="24" :sm="8" :md="5">
          <el-select 
            v-model="categoryFilter" 
            placeholder="全部分类" 
            clearable
            class="filter-select"
          >
            <el-option
              v-for="cat in PRODUCT_CATEGORIES"
              :key="cat.value"
              :label="cat.label"
              :value="cat.value"
            />
          </el-select>
        </el-col>
        <el-col :xs="24" :sm="8" :md="5">
          <el-select
            v-model="statusFilter"
            placeholder="全部状态"
            clearable
            class="filter-select"
          >
            <el-option label="启用" :value="true" />
            <el-option label="禁用" :value="false" />
          </el-select>
        </el-col>
        <el-col :xs="24" :sm="8" :md="5">
          <el-select
            v-model="sortField"
            placeholder="排序方式"
            clearable
            @change="handleSortFieldChange"
            class="filter-select"
          >
            <el-option label="按ID排序" value="id" />
            <el-option label="按名称排序" value="name" />
            <el-option label="按成本排序" value="unitCost" />
          </el-select>
        </el-col>
        <el-col :xs="24" :sm="24" :md="8" class="filter-actions">
          <el-button type="primary" @click="applyFilter">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetFilter">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </el-col>
      </el-row>
    </el-card>

    <!-- 数据表格 - 桌面端 -->
    <el-card class="table-card desktop-only" shadow="never">
      <el-table
        :data="paginatedProducts"
        style="width: 100%"
        :header-cell-style="{ background: '#f8fafc', fontWeight: 600 }"
        stripe
        @sort-change="handleSortChange"
      >
        <el-table-column prop="id" label="产品ID" width="115" sortable="custom">
          <template #default="{ row }">
            <div class="code-cell">
              <el-icon><Document /></el-icon>
              <span class="code-text">{{ row.id }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="产品名称" width="143" sortable="custom">
          <template #default="{ row }">
            <div class="name-cell">
              <span class="name-text">{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="category" label="分类" width="120">
          <template #default="{ row }">
            <el-tag :type="getCategoryType(row.category)" size="small" effect="light">
              {{ getCategoryLabel(row.category) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="配方明细" min-width="200">
          <template #default="{ row }">
            <div class="materials-preview">
              <el-tag
                v-for="(mat, index) in row.materials"
                :key="index"
                size="small"
                effect="light"
                class="material-tag-simple"
                :type="mat.isCostReference ? 'success' : 'info'"
              >
                {{ getMaterialName(mat.materialId, mat.materialName) }}
              </el-tag>
              <div v-if="row.materials.length === 0" class="material-empty">
                <el-icon><Warning /></el-icon>
                <span>暂无配方</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="unitCost" label="单位成本" width="130" sortable="custom">
          <template #default="{ row }">
            <span class="price-text cost">
              ¥{{ (parseFloat(row.unitCost) || 0).toFixed(4) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-switch
              v-if="!productsStore.loading"
              v-model="row.isActive"
              @change="handleToggleStatus(row)"
              active-color="#10b981"
              inactive-color="#cbd5e1"
              :validate-event="false"
              :active-value="true"
              :inactive-value="false"
              inline-prompt
              :active-icon="Check"
              :inactive-icon="Close"
              style="--el-switch-on-color: #10b981; --el-switch-off-color: #cbd5e1;"
            />
            <el-skeleton v-else :rows="1" animated style="width: 40px;" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <div class="action-btns">
              <el-tooltip content="编辑" placement="top">
                <el-button type="primary" circle size="small" @click="handleEdit(row)">
                  <el-icon><Edit /></el-icon>
                </el-button>
              </el-tooltip>
              <el-tooltip content="复制" placement="top">
                <el-button type="warning" circle size="small" @click="handleCopy(row)">
                  <el-icon><CopyDocument /></el-icon>
                </el-button>
              </el-tooltip>
              <el-tooltip content="删除" placement="top">
                <el-button type="danger" circle size="small" @click="handleDelete(row)">
                  <el-icon><Delete /></el-icon>
                </el-button>
              </el-tooltip>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 空状态 -->
      <el-empty v-if="filteredProducts.length === 0" description="暂无产品数据">
        <el-button type="primary" @click="handleAdd">新增产品</el-button>
      </el-empty>

      <!-- 桌面端分页 -->
      <div class="pagination-wrapper desktop-only">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="filteredProducts.length"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 移动端卡片列表 -->
    <div class="mobile-card-list mobile-only">
      <div
        v-for="row in paginatedProducts"
        :key="row.id"
        class="mobile-product-card"
        @click="handleEdit(row)"
      >
        <div class="mobile-card-header">
          <div class="mobile-card-title">
            <span class="mobile-product-name">{{ row.name }}</span>
            <el-tag :type="getCategoryType(row.category)" size="small" effect="light" class="mobile-category-tag">
              {{ getCategoryLabel(row.category) }}
            </el-tag>
          </div>
          <div class="mobile-card-code">{{ row.id }}</div>
        </div>

        <div class="mobile-card-body">
          <div class="mobile-info-row">
            <div class="mobile-info-item">
              <span class="mobile-info-label">单位成本</span>
              <span class="mobile-info-value price-highlight">¥{{ (row.unitCost || 0).toFixed(4) }}</span>
            </div>
            <div class="mobile-info-item">
              <span class="mobile-info-label">原料数量</span>
              <span class="mobile-info-value">{{ row.materials?.length || 0 }} 种</span>
            </div>
          </div>

          <div class="mobile-info-row">
            <div class="mobile-info-item">
              <span class="mobile-info-label">状态</span>
              <el-switch
                v-model="row.isActive"
                @change="(val: boolean) => toggleStatus(row, val)"
                @click.stop
                size="small"
                style="--el-switch-on-color: #10b981; --el-switch-off-color: #cbd5e1;"
              />
            </div>
            <div class="mobile-info-item">
              <span class="mobile-info-label">更新时间</span>
              <span class="mobile-info-value">{{ formatDate(row.updatedAt) }}</span>
            </div>
          </div>
        </div>

        <div class="mobile-card-footer">
          <el-button type="primary" size="small" @click.stop="handleEdit(row)">
            <el-icon><Edit /></el-icon>
            编辑
          </el-button>
          <el-button type="warning" size="small" @click.stop="handleCopy(row)">
            <el-icon><CopyDocument /></el-icon>
            复制
          </el-button>
          <el-button type="danger" size="small" @click.stop="handleDelete(row)">
            <el-icon><Delete /></el-icon>
            删除
          </el-button>
        </div>
      </div>

      <!-- 移动端分页 -->
      <div class="mobile-pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[5, 10, 20]"
          :total="filteredProducts.length"
          layout="prev, pager, next"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <!-- 桌面端新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑产品' : '新增产品'"
      width="850px"
      destroy-on-close
      class="product-dialog desktop-only"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        class="product-form"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="产品ID" prop="id">
              <el-input v-model="form.id" placeholder="如：18559694209" :disabled="isEdit">
                <template #prefix>
                  <el-icon><Document /></el-icon>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="产品名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入产品名称">
                <template #prefix>
                  <el-icon><Food /></el-icon>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="分类" prop="category">
          <el-select v-model="form.category" placeholder="请选择分类" style="width: 100%;">
            <el-option
              v-for="cat in PRODUCT_CATEGORIES"
              :key="cat.value"
              :label="cat.label"
              :value="cat.value"
            />
          </el-select>
        </el-form-item>

        <el-divider content-position="left">
          <el-icon><Box /></el-icon>
          配方明细
        </el-divider>

        <!-- 配方明细 -->
        <div class="materials-section">
          <div class="materials-header">
            <span class="header-label" style="width: 45%;">原料名称</span>
            <span class="header-label" style="width: 25%;">净料量</span>
            <span class="header-label" style="width: 15%;">计成本</span>
            <span class="header-label" style="width: 15%;">操作</span>
          </div>
          <div
            v-for="(item, index) in form.materials"
            :key="index"
            class="material-item"
          >
            <el-select
              v-model="item.materialId"
              placeholder="选择原料"
              style="width: 45%;"
              @change="(val) => handleMaterialChange(val, index)"
              filterable
            >
              <el-option
                v-for="mat in materialsStore.materialList"
                :key="mat.id"
                :label="mat.name"
                :value="mat.id"
              >
                <span>{{ mat.name }}</span>
                <span style="float: right; color: #8492a6; font-size: 13px">
                  ¥{{ mat.purchasePrice.toFixed(4) }}
                </span>
              </el-option>
            </el-select>
            <el-input-number
              v-model="item.netQuantity"
              :precision="2"
              :step="0.1"
              :min="0"
              style="width: 25%;"
              placeholder="净料量"
              @focus="item.netQuantity = Number(item.netQuantity) || 0"
            />
            <el-checkbox v-model="item.isCostReference" style="width: 15%; justify-content: center;">
              计成本
            </el-checkbox>
            <div style="width: 15%; text-align: center;">
              <el-button
                type="danger"
                circle
                size="small"
                @click="removeMaterial(index)"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </div>
          <el-button type="primary" plain @click="addMaterial" class="add-material-btn">
            <el-icon><Plus /></el-icon>
            添加原料
          </el-button>
        </div>

        <el-divider />

        <!-- 成本预览 -->
        <div class="cost-preview">
          <div class="preview-label">
            <el-icon><Coin /></el-icon>
            预估成本
          </div>
          <div class="preview-value">
            ¥{{ (calculatePreviewCost || 0).toFixed(4) }}
          </div>
        </div>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">
            <el-icon><Check /></el-icon>
            确定
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 移动端编辑抽屉 -->
    <el-drawer
      v-model="mobileEditDrawerVisible"
      :title="isEdit ? '编辑产品' : '新增产品'"
      size="100%"
      :with-header="true"
      class="mobile-edit-drawer"
      destroy-on-close
    >
      <div class="mobile-edit-content">
        <!-- 基本信息卡片 -->
        <div class="mobile-form-card">
          <div class="mobile-card-section-title">
            <el-icon><Document /></el-icon>
            基本信息
          </div>
          <div class="mobile-form-item">
            <label class="mobile-form-label">产品ID <span v-if="!isEdit" class="required">*</span></label>
            <el-input 
              v-model="form.id" 
              placeholder="如：18559694209" 
              :disabled="isEdit"
              size="large"
            />
          </div>
          <div class="mobile-form-item">
            <label class="mobile-form-label">产品名称 <span class="required">*</span></label>
            <el-input v-model="form.name" placeholder="请输入产品名称" size="large" />
          </div>
          <div class="mobile-form-item">
            <label class="mobile-form-label">分类 <span class="required">*</span></label>
            <el-select v-model="form.category" placeholder="请选择分类" size="large" style="width: 100%;">
              <el-option
                v-for="cat in PRODUCT_CATEGORIES"
                :key="cat.value"
                :label="cat.label"
                :value="cat.value"
              />
            </el-select>
          </div>
        </div>

        <!-- 配方明细卡片 -->
        <div class="mobile-form-card">
          <div class="mobile-card-section-title">
            <el-icon><Box /></el-icon>
            配方明细
            <span class="material-count">{{ form.materials.length }} 种原料</span>
          </div>
          
          <!-- 原料列表 -->
          <div class="mobile-materials-list">
            <div
              v-for="(item, index) in form.materials"
              :key="index"
              class="mobile-material-item"
            >
              <div class="mobile-material-header">
                <span class="mobile-material-index">#{{ index + 1 }}</span>
                <el-button type="danger" link size="small" @click="removeMaterial(index)">
                  <el-icon><Delete /></el-icon>
                  删除
                </el-button>
              </div>
              <div class="mobile-material-form">
                <div class="mobile-form-item">
                  <label class="mobile-form-label">原料</label>
                  <el-select
                    v-model="item.materialId"
                    placeholder="选择原料"
                    @change="(val) => handleMaterialChange(val, index)"
                    filterable
                    size="large"
                    style="width: 100%;"
                  >
                    <el-option
                      v-for="mat in materialsStore.materialList"
                      :key="mat.id"
                      :label="mat.name"
                      :value="mat.id"
                    >
                      <span>{{ mat.name }}</span>
                      <span style="float: right; color: #8492a6; font-size: 13px">
                        ¥{{ mat.purchasePrice.toFixed(4) }}
                      </span>
                    </el-option>
                  </el-select>
                </div>
                <div class="mobile-form-row">
                  <div class="mobile-form-item half">
                    <label class="mobile-form-label">净料量</label>
                    <el-input-number
                      v-model="item.netQuantity"
                      :precision="2"
                      :step="0.1"
                      :min="0"
                      style="width: 100%;"
                      placeholder="数量"
                      size="large"
                      @focus="item.netQuantity = Number(item.netQuantity) || 0"
                    />
                  </div>
                  <div class="mobile-form-item half">
                    <label class="mobile-form-label">计成本</label>
                    <div class="mobile-checkbox-wrapper">
                      <el-checkbox v-model="item.isCostReference" size="large">
                        计入成本
                      </el-checkbox>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 添加原料按钮 -->
          <el-button type="primary" plain @click="addMaterial" class="mobile-add-material-btn">
            <el-icon><Plus /></el-icon>
            添加原料
          </el-button>
        </div>

        <!-- 成本预览卡片 -->
        <div class="mobile-form-card cost-card">
          <div class="mobile-cost-preview">
            <div class="mobile-preview-label">
              <el-icon><Coin /></el-icon>
              预估成本
            </div>
            <div class="mobile-preview-value">
              ¥{{ (calculatePreviewCost || 0).toFixed(4) }}
            </div>
          </div>
        </div>
      </div>

      <!-- 底部操作按钮 -->
      <template #footer>
        <div class="mobile-drawer-footer">
          <el-button size="large" @click="mobileEditDrawerVisible = false" class="footer-btn">取消</el-button>
          <el-button type="primary" size="large" @click="handleMobileSubmit" class="footer-btn">
            <el-icon><Check /></el-icon>
            保存
          </el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 导入配方对话框 -->
    <el-dialog v-model="showImportDialog" title="导入配方" width="800px" destroy-on-close>
      <el-upload
        drag
        action="#"
        :auto-upload="false"
        :on-change="handleFileChange"
        accept=".xlsx,.xls"
        :limit="1"
        class="upload-area"
      >
        <el-icon class="el-icon--upload" :size="48"><UploadFilled /></el-icon>
        <div class="el-upload__text">
          拖拽文件到此处或 <em>点击上传</em>
        </div>
        <template #tip>
          <div class="el-upload__tip">
            请上传BOM物料清单Excel文件
          </div>
        </template>
      </el-upload>

      <!-- 预览区域 -->
      <div v-if="importPreview.total > 0" class="import-preview">
        <el-divider />
        <h4>导入预览</h4>
        <el-row :gutter="20" class="preview-stats">
          <el-col :span="8">
            <div class="preview-stat">
              <span class="stat-num">{{ importPreview.total }}</span>
              <span class="stat-label">总记录数</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="preview-stat">
              <span class="stat-num blue">{{ importPreview.materials }}</span>
              <span class="stat-label">原料</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="preview-stat">
              <span class="stat-num green">{{ importPreview.products }}</span>
              <span class="stat-label">产品</span>
            </div>
          </el-col>
        </el-row>

        <!-- 导入策略选择 -->
        <el-form label-width="100px" class="import-mode-form">
          <el-form-item label="导入策略">
            <el-radio-group v-model="importMode">
              <el-radio label="overwrite">覆盖现有数据</el-radio>
              <el-radio label="skip">跳过重复数据</el-radio>
              <el-radio label="merge">合并数据</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-form>

        <!-- 重复数据提示 -->
        <el-alert
          v-if="duplicateInfo.materials > 0 || duplicateInfo.products > 0"
          :title="`发现重复数据：${duplicateInfo.materials} 个原料, ${duplicateInfo.products} 个产品`"
          type="warning"
          :closable="false"
          show-icon
          class="duplicate-alert"
        />

        <el-alert
          v-if="importErrors.length > 0"
          :title="`发现 ${importErrors.length} 个警告`"
          type="warning"
          :closable="false"
          show-icon
        >
          <div v-for="(error, index) in importErrors.slice(0, 5)" :key="index" class="error-item">
            {{ error }}
          </div>
          <div v-if="importErrors.length > 5" class="more-errors">
            ...还有 {{ importErrors.length - 5 }} 个警告
          </div>
        </el-alert>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="showImportDialog = false">取消</el-button>
          <el-button
            type="primary"
            :disabled="importPreview.total === 0"
            @click="confirmImport"
          >
            <el-icon><Check /></el-icon>
            确认导入 ({{ importPreview.valid }}条)
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onActivated } from 'vue'
import { 
  Plus, 
  Search, 
  Delete, 
  Upload, 
  Food, 
  Document,
  Edit,
  CopyDocument,
  Refresh,
  Check,
  Close,
  Box,
  Coin,
  FolderOpened,
  CircleCheck,
  UploadFilled,
  MoreFilled,
  Warning,
  Download
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useProductsStore } from '@/stores/products'
import { useMaterialsStore } from '@/stores/materials'
import { useOperationLogsStore } from '@/stores/operationLogs'
import { PRODUCT_CATEGORIES } from '@/types'
import type { Product, ProductMaterial } from '@/types'
import { parseExcelFile, extractMaterials, extractProducts } from '@/utils/excelImporter'
import * as XLSX from 'xlsx'

const productsStore = useProductsStore()
const materialsStore = useMaterialsStore()
const logsStore = useOperationLogsStore()

const searchQuery = ref('')
const categoryFilter = ref('')
const statusFilter = ref('')
const sortField = ref('')
const sortOrder = ref('')
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref()

// 移动端抽屉显示控制
const mobileEditDrawerVisible = ref(false)

// 检测是否为移动设备
const isMobile = () => {
  return window.innerWidth <= 768
}

// 导入相关
const showImportDialog = ref(false)
const importPreview = ref({ total: 0, materials: 0, products: 0, valid: 0 })
const importErrors = ref<string[]>([])
const parsedData = ref<{ materials: any[], products: any[] }>({ materials: [], products: [] })
const importMode = ref<'overwrite' | 'skip' | 'merge'>('overwrite')
const duplicateInfo = ref({ materials: 0, products: 0 })

const form = ref<Partial<Product> & { materials: ProductMaterial[] }>({
  id: '',
  name: '',
  category: '',
  materials: [],
  isActive: true
})

const rules = {
  id: [{ required: true, message: '请输入产品ID', trigger: 'blur' }],
  name: [{ required: true, message: '请输入产品名称', trigger: 'blur' }],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }]
}

// 统计数据
const activeProducts = computed(() => {
  return productsStore.productList.filter(p => p.isActive).length
})

const avgCost = computed(() => {
  if (productsStore.productList.length === 0) return '0.00'
  const total = productsStore.productList.reduce((sum, p) => sum + (p.unitCost || 0), 0)
  return (total / productsStore.productList.length).toFixed(2)
})

const categoryCount = computed(() => {
  const categories = new Set(productsStore.productList.map(p => p.category))
  return categories.size
})

const filteredProducts = computed(() => {
  let result = [...productsStore.productList]

  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(p => p.name.toLowerCase().includes(query))
  }

  if (categoryFilter.value) {
    result = result.filter(p => p.category === categoryFilter.value)
  }

  if (statusFilter.value !== '') {
    result = result.filter(p => p.isActive === (statusFilter.value === 'true'))
  }

  // 排序处理
  if (sortField.value) {
    const field = sortField.value as keyof Product
    const order = sortOrder.value || 'asc'

    result.sort((a, b) => {
      const aVal = a[field]
      const bVal = b[field]

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return order === 'asc'
          ? aVal.localeCompare(bVal, 'zh-CN')
          : bVal.localeCompare(aVal, 'zh-CN')
      }

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return order === 'asc' ? aVal - bVal : bVal - aVal
      }

      return 0
    })
  }

  return result
})

const calculatePreviewCost = computed(() => {
  let total = 0
  form.value.materials.forEach(item => {
    if (item.isCostReference && item.materialId) {
      const material = materialsStore.getMaterialById(item.materialId)
      if (material) {
        total += item.netQuantity * material.purchasePrice
      }
    }
  })
  return total
})

const getCategoryLabel = (value: string) => {
  const cat = PRODUCT_CATEGORIES.find(c => c.value === value)
  return cat?.label || value
}

const getCategoryType = (value: string) => {
  const typeMap: Record<string, string> = {
    'main': 'danger',
    'side': 'success',
    'drink': 'warning',
    'dessert': 'info',
    'other': 'info'
  }
  return typeMap[value] || 'info'
}

// 获取最新的原料名称（从原料库中实时查询）
const getMaterialName = (materialId: string, defaultName: string) => {
  const material = materialsStore.getMaterialById(materialId)
  return material?.name || defaultName || materialId
}

const applyFilter = () => {
  // 筛选逻辑已在 computed 中实现
}

const resetFilter = () => {
  searchQuery.value = ''
  categoryFilter.value = ''
  statusFilter.value = ''
  sortField.value = ''
  sortOrder.value = ''
}

// 分页相关
const currentPage = ref(1)
const pageSize = ref(10)

const handlePageChange = (page: number) => {
  currentPage.value = page
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
}

// 分页后的产品列表
const paginatedProducts = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredProducts.value.slice(start, end)
})

// 日期格式化
const formatDate = (timestamp: number) => {
  if (!timestamp) return '--'
  const date = new Date(timestamp)
  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric'
  })
}

const handleSortFieldChange = (val: string) => {
  sortField.value = val || ''
  sortOrder.value = val ? 'asc' : ''
}

const handleSortChange = ({ prop, order }: { prop: string; order: string }) => {
  sortField.value = prop || ''
  sortOrder.value = order === 'descending' ? 'desc' : order === 'ascending' ? 'asc' : ''
}

// 刷新数据
const refreshData = async () => {
  // 重新获取原料数据（确保价格是最新的）
  await materialsStore.fetchMaterials()
  // 重新获取产品数据（重新计算单位成本）
  await productsStore.fetchProducts()
}

// 页面挂载时刷新数据
onMounted(() => {
  refreshData()
})

// 页面激活时刷新数据（从其他页面返回时）
onActivated(() => {
  refreshData()
})

const handleAdd = () => {
  isEdit.value = false
  form.value = {
    id: '',
    name: '',
    category: '',
    materials: [],
    isActive: true
  }
  // 根据设备类型显示不同的编辑界面
  if (isMobile()) {
    mobileEditDrawerVisible.value = true
  } else {
    dialogVisible.value = true
  }
}

const handleEdit = (row: Product) => {
  isEdit.value = true
  form.value = {
    ...row,
    materials: [...row.materials.map(m => ({ ...m }))]
  }
  // 根据设备类型显示不同的编辑界面
  if (isMobile()) {
    mobileEditDrawerVisible.value = true
  } else {
    dialogVisible.value = true
  }
}

const handleCopy = async (row: Product) => {
  try {
    const { value: newName } = await ElMessageBox.prompt(
      '请输入新产品名称',
      '复制产品',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputValue: `${row.name}_副本`,
        inputValidator: (value) => {
          if (!value) return '请输入产品名称'
          return true
        }
      }
    )
    
    productsStore.copyProduct(row.id, newName)
    ElMessage.success('复制成功')
  } catch {
    // 用户取消
  }
}

// 导出产品配方数据
const exportData = () => {
  try {
    // 准备导出数据
    const exportList = filteredProducts.value.map(product => {
      // 获取配方明细字符串
      const materialsStr = product.materials.map(mat => {
        const materialName = getMaterialName(mat.materialId, mat.materialName)
        return `${materialName}(${mat.netQuantity})`
      }).join('、')

      return {
        '产品ID': product.id,
        '产品名称': product.name,
        '分类': getCategoryLabel(product.category),
        '配方明细': materialsStr || '暂无配方',
        '原料数量': product.materials.length,
        '单位成本': product.unitCost,
        '状态': product.isActive ? '启用' : '禁用'
      }
    })

    if (exportList.length === 0) {
      ElMessage.warning('没有可导出的数据')
      return
    }

    // 创建工作表
    const ws = XLSX.utils.json_to_sheet(exportList)

    // 设置列宽
    const colWidths = [
      { wch: 12 },  // 产品ID
      { wch: 20 },  // 产品名称
      { wch: 10 },  // 分类
      { wch: 60 },  // 配方明细
      { wch: 10 },  // 原料数量
      { wch: 12 },  // 单位成本
      { wch: 8 }    // 状态
    ]
    ws['!cols'] = colWidths

    // 创建工作簿
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '产品配方')

    // 生成文件名
    const now = new Date()
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
    const fileName = `产品配方_${dateStr}.xlsx`

    // 下载文件
    XLSX.writeFile(wb, fileName)

    ElMessage.success(`成功导出 ${exportList.length} 条产品配方数据`)

    // 记录操作日志
    logsStore.addLog(
      'export',
      'product',
      `导出产品配方，共 ${exportList.length} 条数据`,
      '',
      fileName
    )
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败，请重试')
  }
}

const handleToggleStatus = async (row: Product) => {
  const newStatus = !row.isActive
  try {
    await productsStore.toggleProductStatus(row.id)
    ElMessage.success(newStatus ? '已启用' : '已禁用')
  } catch (error) {
    // 如果API调用失败，恢复原始状态
    row.isActive = !newStatus
    ElMessage.error('状态切换失败')
  }
}

const handleDelete = (row: Product) => {
  ElMessageBox.confirm(
    `确定要删除产品 "${row.name}" 吗？`,
    '确认删除',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    productsStore.deleteProduct(row.id)
    ElMessage.success('删除成功')
  }).catch(() => {})
}

const addMaterial = () => {
  form.value.materials.push({
    materialId: '',
    materialName: '',
    netQuantity: 0,
    grossQuantity: 0,
    isCostReference: true
  })
}

const removeMaterial = (index: number) => {
  form.value.materials.splice(index, 1)
}

const handleMaterialChange = (materialId: string, index: number) => {
  const material = materialsStore.getMaterialById(materialId)
  if (material) {
    form.value.materials[index].materialName = material.name
    form.value.materials[index].grossQuantity = form.value.materials[index].netQuantity
  }
}

// 执行提交操作（桌面端和移动端共用逻辑）
const executeSubmit = () => {
  if (isEdit.value) {
    productsStore.updateProduct(form.value.id!, form.value)
    ElMessage.success('修改成功')
  } else {
    productsStore.addProduct(form.value as Omit<Product, 'createdAt' | 'updatedAt' | 'unitCost'>)
    ElMessage.success('新增成功')
  }
  dialogVisible.value = false
  mobileEditDrawerVisible.value = false
}

// 桌面端提交
const handleSubmit = async () => {
  if (!formRef.value) return

  if (form.value.materials.length === 0) {
    ElMessage.warning('请至少添加一种原料')
    return
  }

  await formRef.value.validate((valid: boolean) => {
    if (valid) {
      executeSubmit()
    }
  })
}

// 移动端提交（简化验证）
const handleMobileSubmit = () => {
  // 基础验证
  if (!form.value.id) {
    ElMessage.error('请输入产品ID')
    return
  }
  if (!form.value.name) {
    ElMessage.error('请输入产品名称')
    return
  }
  if (!form.value.category) {
    ElMessage.error('请选择分类')
    return
  }
  if (form.value.materials.length === 0) {
    ElMessage.warning('请至少添加一种原料')
    return
  }
  // 验证每个原料是否选择了
  for (let i = 0; i < form.value.materials.length; i++) {
    if (!form.value.materials[i].materialId) {
      ElMessage.error(`请选择第 ${i + 1} 个原料`)
      return
    }
  }

  executeSubmit()
}

// 处理文件上传
const handleFileChange = async (file: any) => {
  if (!file) return

  try {
    const jsonData = await parseExcelFile(file.raw)
    const materials = extractMaterials(jsonData)
    const products = extractProducts(jsonData, materials)

    parsedData.value = {
      materials: materials || [],
      products: products || []
    }
    importPreview.value = {
      total: materials.length + products.length,
      materials: materials.length,
      products: products.length,
      valid: materials.length + products.length
    }
    
    const existingMaterialIds = new Set(materialsStore.materialList.map(m => m.id))
    const existingProductIds = new Set(productsStore.productList.map(p => p.id))
    
    duplicateInfo.value = {
      materials: materials.filter((m: any) => existingMaterialIds.has(m.id)).length,
      products: products.filter((p: any) => existingProductIds.has(p.id)).length
    }
    
    importErrors.value = []

    ElMessage.success(`解析完成，共 ${importPreview.value.total} 条记录`)
  } catch (error: any) {
    ElMessage.error(error.message || '解析失败')
  }
}

// 确认导入
const confirmImport = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要导入 ${importPreview.value.materials} 个原料和 ${importPreview.value.products} 个产品吗？`,
      '确认导入',
      { type: 'warning' }
    )

    // 导入逻辑
    ElMessage.success('导入成功')
    showImportDialog.value = false
    
    // 重置预览数据
    importPreview.value = { total: 0, materials: 0, products: 0, valid: 0 }
    importErrors.value = []
    parsedData.value = { materials: [], products: [] }
    duplicateInfo.value = { materials: 0, products: 0 }
    importMode.value = 'overwrite'
  } catch {
    // 用户取消
  }
}
</script>

<style scoped>
.products-page {
  max-width: 1600px;
  margin: 0 auto;
}

/* 操作按钮 */
.page-actions {
  display: flex;
  justify-content: flex-end;
  gap: 16px;
  margin-bottom: 24px;
}

/* 美化操作按钮 */
.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0 20px 0 0;
  height: 44px;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.action-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.action-btn:active {
  transform: translateY(0);
}

.btn-icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  margin-left: 4px;
  transition: all 0.3s ease;
}

.btn-text {
  margin-left: 4px;
}

/* 导入按钮 - 橙色主题 */
.btn-import {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
}

.btn-import:hover {
  background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
}

.btn-import .btn-icon-wrapper {
  background: rgba(255, 255, 255, 0.2);
}

/* 新增按钮 - 蓝色主题 */
.btn-add {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: white;
}

.btn-add:hover {
  background: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%);
}

.btn-add .btn-icon-wrapper {
  background: rgba(255, 255, 255, 0.2);
}

/* 导出按钮 - 绿色主题 */
.btn-export {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
}

.btn-export:hover {
  background: linear-gradient(135deg, #34d399 0%, #10b981 100%);
}

.btn-export .btn-icon-wrapper {
  background: rgba(255, 255, 255, 0.2);
}

.header-actions {
  display: flex;
  gap: 12px;
}

.header-actions .el-button {
  padding: 12px 24px;
}

/* 统计栏 */
.stats-bar {
  margin-bottom: 24px;
}

.stat-item {
  background: white;
  border-radius: var(--radius);
  padding: 16px 20px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--slate-200);
}

.stat-icon {
  width: 44px;
  height: 44px;
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon.blue {
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  color: #2563eb;
}

.stat-icon.green {
  background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%);
  color: #059669;
}

.stat-icon.orange {
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  color: #d97706;
}

.stat-icon.purple {
  background: linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%);
  color: #6366f1;
}

.stat-icon .el-icon {
  font-size: 22px;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  color: var(--slate-800);
  line-height: 1.2;
}

.stat-label {
  font-size: 12px;
  color: var(--slate-500);
  font-weight: 500;
}

/* 筛选卡片 */
.filter-card {
  margin-bottom: 20px;
}

.search-input :deep(.el-input__wrapper) {
  border-radius: var(--radius);
}

.filter-select {
  width: 100%;
}

.filter-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

/* 表格卡片 */
.table-card {
  margin-bottom: 20px;
}

/* 表格单元格样式 */
.code-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--slate-600);
}

.code-cell .el-icon {
  color: var(--slate-400);
  font-size: 14px;
}

.code-text {
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 13px;
  font-weight: 500;
}

.name-cell .name-text {
  font-weight: 600;
  color: var(--slate-800);
}

.materials-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 4px 0;
}

.material-tag-simple {
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 4px;
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.material-tag-simple.el-tag--success {
  background-color: #ecfdf5;
  border-color: #6ee7b7;
  color: #059669;
}

.material-tag-simple.el-tag--info {
  background-color: #f1f5f9;
  border-color: #e2e8f0;
  color: #64748b;
}

.material-empty {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #94a3b8;
  font-size: 13px;
  padding: 6px 10px;
  background: #f8fafc;
  border-radius: 4px;
  border: 1px dashed #cbd5e1;
}

.material-empty .el-icon {
  font-size: 14px;
  color: #f59e0b;
}

.price-text {
  font-weight: 600;
  font-family: 'Monaco', 'Menlo', monospace;
}

.price-text.cost {
  color: #ef4444;
}

.action-btns {
  display: flex;
  gap: 8px;
}

/* 对话框样式 */
.product-dialog :deep(.el-dialog__header) {
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.product-form :deep(.el-divider__text) {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: var(--slate-700);
}

.materials-section {
  background: var(--slate-50);
  border-radius: var(--radius);
  padding: 16px;
  margin-bottom: 16px;
}

.materials-header {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--slate-200);
  font-weight: 600;
  color: var(--slate-700);
  font-size: 14px;
}

.header-label {
  text-align: center;
}

.material-item {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.add-material-btn {
  width: 100%;
  margin-top: 10px;
}

.cost-preview {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
  border-radius: var(--radius);
  border: 1px solid #a7f3d0;
}

.preview-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #059669;
}

.preview-value {
  font-size: 24px;
  font-weight: 700;
  color: #059669;
  font-family: 'Monaco', 'Menlo', monospace;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* 上传区域 */
.upload-area :deep(.el-upload-dragger) {
  width: 100%;
  padding: 40px;
}

.import-preview {
  margin-top: 20px;
}

.preview-stats {
  margin-bottom: 20px;
}

.preview-stat {
  text-align: center;
  padding: 16px;
  background: var(--slate-50);
  border-radius: var(--radius);
}

.stat-num {
  display: block;
  font-size: 28px;
  font-weight: 700;
  color: var(--slate-800);
  margin-bottom: 4px;
}

.stat-num.blue {
  color: #2563eb;
}

.stat-num.green {
  color: #059669;
}

.import-mode-form {
  margin: 20px 0;
}

.duplicate-alert {
  margin-bottom: 16px;
}

.error-item {
  padding: 4px 0;
  font-size: 13px;
}

.more-errors {
  margin-top: 8px;
  color: var(--slate-500);
  font-size: 13px;
}

/* 响应式 - 平板 */
@media (max-width: 1024px) {
  .products-page {
    padding: 0;
  }

  .filter-actions {
    flex-wrap: wrap;
    gap: 8px;
  }

  .product-dialog :deep(.el-dialog) {
    width: 90% !important;
    max-width: 800px;
  }

  .import-dialog :deep(.el-dialog) {
    width: 90% !important;
    max-width: 600px;
  }
}

/* 响应式 - 手机 */
@media (max-width: 768px) {
  .products-page {
    padding: 0;
  }

  .page-actions {
    flex-direction: column;
    gap: 10px;
    margin-bottom: 16px;
  }

  .page-actions .el-button {
    width: 100%;
    padding: 14px 24px;
    font-size: 15px;
    margin: 0;
  }

  .stats-bar {
    margin-bottom: 16px;
  }

  .stat-item {
    margin-bottom: 8px;
    padding: 12px 16px;
  }

  .stat-icon {
    width: 40px;
    height: 40px;
  }

  .stat-icon .el-icon {
    font-size: 18px;
  }

  .stat-value {
    font-size: 18px;
  }

  .stat-label {
    font-size: 11px;
  }

  .filter-card {
    margin-bottom: 16px;
  }

  .filter-card :deep(.el-card__body) {
    padding: 16px;
  }

  .search-input,
  .filter-select {
    margin-bottom: 12px;
  }

  .filter-actions {
    justify-content: stretch;
    margin-top: 0;
    flex-wrap: nowrap;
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

  /* 表格移动端优化 */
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

  .action-btns {
    gap: 4px;
  }

  .action-btns .el-button {
    width: 28px;
    height: 28px;
  }

  .pagination-wrapper {
    display: flex;
    justify-content: flex-end;
    padding-top: 20px;
    border-top: 1px solid var(--slate-200);
    margin-top: 20px;
  }

  .pagination-wrapper :deep(.el-pagination) {
    justify-content: flex-end;
  }

  .pagination-wrapper :deep(.el-pagination) {
    justify-content: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  /* 对话框移动端优化 */
  .product-dialog :deep(.el-dialog) {
    width: 95% !important;
    max-width: none;
    margin: 10px auto;
  }

  .product-dialog :deep(.el-dialog__body) {
    padding: 16px;
    max-height: calc(80vh - 120px);
    overflow-y: auto;
  }

  .product-form :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  .product-form :deep(.el-form-item__label) {
    font-size: 13px;
  }

  .product-form :deep(.el-row) {
    flex-direction: column;
  }

  .product-form :deep(.el-col-12) {
    width: 100%;
    max-width: 100%;
    flex: 0 0 100%;
    padding: 0 !important;
  }

  /* BOM表格移动端 */
  .bom-table :deep(.el-table) {
    font-size: 12px;
  }

  .bom-inputs {
    flex-wrap: wrap;
    gap: 8px;
  }

  .bom-inputs .el-select,
  .bom-inputs .el-input-number {
    width: 100%;
  }

  /* 导入对话框 */
  .import-dialog :deep(.el-dialog) {
    width: 95% !important;
    margin: 10px auto;
  }

  .import-dialog :deep(.el-dialog__body) {
    padding: 16px;
  }

  .import-preview :deep(.el-table) {
    font-size: 12px;
  }

  /* 成本分析对话框 */
  .cost-analysis-dialog :deep(.el-dialog) {
    width: 95% !important;
    margin: 10px auto;
  }

  .cost-analysis-dialog :deep(.el-dialog__body) {
    padding: 16px;
  }

  .cost-chart {
    height: 200px;
  }
}

/* 响应式 - 小屏手机 */
@media (max-width: 480px) {
  .stat-item {
    padding: 10px 12px;
  }

  .stat-icon {
    width: 36px;
    height: 36px;
  }

  .stat-value {
    font-size: 16px;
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

  .product-name-cell {
    font-size: 13px;
  }

  .category-tag {
    font-size: 11px;
  }
}

/* 移动端卡片列表样式 */
.mobile-card-list {
  display: none;
}

.mobile-product-card {
  background: white;
  border-radius: var(--radius-md);
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--slate-200);
  cursor: pointer;
  transition: all 0.2s ease;
}

.mobile-product-card:active {
  transform: scale(0.98);
  background: var(--slate-50);
}

.mobile-card-header {
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--slate-100);
}

.mobile-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.mobile-product-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--slate-800);
  flex: 1;
  word-break: break-all;
}

.mobile-category-tag {
  flex-shrink: 0;
}

.mobile-card-code {
  font-size: 12px;
  color: var(--slate-500);
  font-family: 'Monaco', 'Menlo', monospace;
}

.mobile-card-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mobile-info-row {
  display: flex;
  gap: 16px;
}

.mobile-info-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.mobile-info-label {
  font-size: 11px;
  color: var(--slate-400);
  font-weight: 500;
}

.mobile-info-value {
  font-size: 13px;
  color: var(--slate-700);
  font-weight: 500;
}

.mobile-card-footer {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--slate-100);
}

.mobile-card-footer .el-button {
  flex: 1;
  padding: 8px 12px;
  font-size: 13px;
}

.mobile-pagination {
  padding: 16px 0;
  display: flex;
  justify-content: center;
}

/* 禁用开关动画，避免页面卡顿 */
:deep(.el-switch__core) {
  transition: none !important;
}

:deep(.el-switch__action) {
  transition: none !important;
}

/* 响应式 - 手机 */
@media (max-width: 768px) {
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

  .mobile-product-card {
    padding: 14px;
    margin-bottom: 10px;
  }

  .mobile-product-name {
    font-size: 15px;
  }

  .mobile-info-label {
    font-size: 10px;
  }

  .mobile-info-value {
    font-size: 12px;
  }

  .mobile-card-footer .el-button {
    padding: 6px 10px;
    font-size: 12px;
  }
}

/* 响应式 - 小屏手机 */
@media (max-width: 480px) {
  .stat-item {
    padding: 10px 12px;
  }

  .stat-icon {
    width: 36px;
    height: 36px;
  }

  .stat-value {
    font-size: 16px;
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

  .product-name-cell {
    font-size: 13px;
  }

  .category-tag {
    font-size: 11px;
  }
}

/* ==================== 移动端编辑抽屉样式 ==================== */
.mobile-edit-drawer :deep(.el-drawer__header) {
  margin-bottom: 0;
  padding: 16px 20px;
  border-bottom: 1px solid var(--slate-200);
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.mobile-edit-drawer :deep(.el-drawer__header span) {
  font-size: 18px;
  font-weight: 600;
  color: var(--slate-800);
}

.mobile-edit-drawer :deep(.el-drawer__body) {
  padding: 0;
  background: var(--slate-50);
}

.mobile-edit-content {
  padding: 16px;
  padding-bottom: 100px;
}

.mobile-form-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.mobile-form-card.cost-card {
  background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
  border: 1px solid #a7f3d0;
}

.mobile-card-section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--slate-800);
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--slate-100);
}

.mobile-card-section-title .el-icon {
  font-size: 20px;
  color: #3b82f6;
}

.material-count {
  margin-left: auto;
  font-size: 13px;
  color: var(--slate-500);
  font-weight: 500;
}

.mobile-form-item {
  margin-bottom: 20px;
}

.mobile-form-item:last-child {
  margin-bottom: 0;
}

.mobile-form-row {
  display: flex;
  gap: 12px;
}

.mobile-form-row .mobile-form-item.half {
  flex: 1;
  min-width: 0;
}

.mobile-form-label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--slate-700);
  margin-bottom: 8px;
}

.mobile-form-label .required {
  color: #ef4444;
  margin-left: 2px;
}

/* 原料列表 */
.mobile-materials-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.mobile-material-item {
  background: var(--slate-50);
  border-radius: 12px;
  padding: 16px;
  border: 1px solid var(--slate-200);
}

.mobile-material-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.mobile-material-index {
  font-size: 13px;
  font-weight: 600;
  color: #3b82f6;
  background: #dbeafe;
  padding: 4px 10px;
  border-radius: 20px;
}

.mobile-material-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mobile-checkbox-wrapper {
  height: 40px;
  display: flex;
  align-items: center;
}

.mobile-add-material-btn {
  width: 100%;
  margin-top: 16px;
  height: 44px;
}

/* 成本预览 */
.mobile-cost-preview {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mobile-preview-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #059669;
}

.mobile-preview-label .el-icon {
  font-size: 20px;
}

.mobile-preview-value {
  font-size: 24px;
  font-weight: 700;
  color: #059669;
  font-family: 'Monaco', 'Menlo', monospace;
}

/* 底部操作按钮 */
.mobile-drawer-footer {
  display: flex;
  gap: 12px;
  padding: 16px 20px;
  background: white;
  border-top: 1px solid var(--slate-200);
}

.mobile-drawer-footer .footer-btn {
  flex: 1;
  height: 48px;
  font-size: 16px;
}

/* 移动端隐藏桌面端元素 */
@media (max-width: 768px) {
  .desktop-only {
    display: none !important;
  }
}

/* 桌面端隐藏移动端元素 */
@media (min-width: 769px) {
  .mobile-edit-drawer {
    display: none !important;
  }
}
</style>