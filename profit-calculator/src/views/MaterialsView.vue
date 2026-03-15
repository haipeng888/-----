<template>
  <div class="materials-page">
    <!-- 操作按钮 -->
    <div class="page-actions">
      <el-button class="action-btn btn-add" size="large" @click="handleAdd">
        <div class="btn-icon-wrapper">
          <el-icon><Plus /></el-icon>
        </div>
        <span class="btn-text">新增原料</span>
      </el-button>
      <el-button
        v-if="selectedMaterials.length > 0"
        class="action-btn btn-batch"
        size="large"
        @click="openBatchCategoryDialog"
      >
        <div class="btn-icon-wrapper">
          <el-icon><FolderOpened /></el-icon>
        </div>
        <span class="btn-text">批量修改 ({{ selectedMaterials.length }})</span>
      </el-button>
      <el-button
        class="action-btn btn-category"
        size="large"
        @click="openCategoryManager"
      >
        <div class="btn-icon-wrapper">
          <el-icon><Setting /></el-icon>
        </div>
        <span class="btn-text">分类管理</span>
      </el-button>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="16" class="stats-bar">
      <el-col :xs="12" :sm="6">
        <div class="stat-item">
          <div class="stat-icon blue">
            <el-icon><Box /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ materials.length }}</span>
            <span class="stat-label">原料总数</span>
          </div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6">
        <div class="stat-item">
          <div class="stat-icon green">
            <el-icon><TrendCharts /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ avgYieldRate }}%</span>
            <span class="stat-label">平均出成率</span>
          </div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6">
        <div class="stat-item">
          <div class="stat-icon orange">
            <el-icon><Money /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">¥{{ avgPrice }}</span>
            <span class="stat-label">平均单价</span>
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
            placeholder="搜索原料名称或编码"
            clearable
            @clear="handleSearch"
            @input="handleSearch"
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
            @change="handleSearch"
            class="filter-select"
          >
            <el-option
              v-for="cat in effectiveCategories"
              :key="cat.value"
              :label="cat.label"
              :value="cat.value"
            />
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
            <el-option label="按编码排序" value="id" />
            <el-option label="按名称排序" value="name" />
            <el-option label="按价格排序" value="purchasePrice" />
            <el-option label="按出成率排序" value="yieldRate" />
          </el-select>
        </el-col>
        <el-col :xs="24" :sm="24" :md="8" class="filter-actions">
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetFilter">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
          <el-button type="success" plain @click="exportData">
            <el-icon><Download /></el-icon>
            导出
          </el-button>
        </el-col>
      </el-row>
    </el-card>

    <!-- 数据表格 - 桌面端 -->
    <el-card class="table-card desktop-only" shadow="never">
      <el-table
        :data="paginatedMaterials"
        style="width: 100%"
        v-loading="loading"
        @sort-change="handleSortChange"
        @selection-change="handleSelectionChange"
        :header-cell-style="{ background: '#f8fafc', fontWeight: 600 }"
        stripe
        ref="tableRef"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column prop="id" label="物料编码" min-width="120" sortable="custom">
          <template #default="{ row }">
            <div class="code-cell">
              <el-icon><Document /></el-icon>
              <span class="code-text">{{ row.id }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="原料名称" min-width="150" sortable="custom">
          <template #default="{ row }">
            <div class="name-cell">
              <span class="name-text">{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="category" label="分类" width="100" sortable="custom">
          <template #default="{ row }">
            <el-tag :type="getCategoryType(row.category)" size="small" effect="light">
              {{ getCategoryLabel(row.category) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="unit" label="使用单位" width="70" align="center">
          <template #default="{ row }">
            <span class="unit-text">{{ row.unit }}</span>
          </template>
        </el-table-column>
        <el-table-column label="整件采购" width="140" align="center">
          <template #default="{ row }">
            <div class="bulk-info">
              <span class="bulk-price price-highlight">¥{{ (parseFloat(row.bulkPurchasePrice) || 0).toFixed(2) }}</span>
              <span class="bulk-detail">/{{ row.bulkUnit || '件' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="bulkQuantity" label="整件数量" width="120" sortable="custom" align="center">
          <template #default="{ row }">
            <span class="quantity-text">{{ parseFloat(row.bulkQuantity) || 0 }} {{ row.unit }}</span>
          </template>
        </el-table-column>
        <el-table-column label="计算模式" width="100" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.priceCalcMode === 'auto' ? 'success' : 'warning'"
              size="small"
              effect="light"
            >
              {{ row.priceCalcMode === 'auto' ? '自动' : '手动' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="purchasePrice" label="采购单价" width="130" sortable="custom">
          <template #default="{ row }">
            <span class="price-text unit price-highlight">
              ¥{{ (parseFloat(row.purchasePrice) || 0).toFixed(4) }}
            </span>
          </template>
        </el-table-column>
        <!-- 出成率列已隐藏 -->
        <!--
        <el-table-column prop="yieldRate" label="出成率" width="100" sortable="custom" align="center">
          <template #default="{ row }">
            <el-progress
              :percentage="Number(row.yieldRate) || 0"
              :color="getYieldColor(Number(row.yieldRate) || 0)"
              :show-text="true"
              :stroke-width="8"
            />
          </template>
        </el-table-column>
        -->
        <el-table-column prop="supplier" label="供应商" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="supplier-cell" v-if="row.supplier">
              <el-icon><OfficeBuilding /></el-icon>
              <span>{{ row.supplier }}</span>
            </div>
            <span v-else class="empty-text">--</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <div class="action-btns">
              <el-tooltip content="编辑" placement="top">
                <el-button type="primary" circle size="small" @click="handleEdit(row)">
                  <el-icon><Edit /></el-icon>
                </el-button>
              </el-tooltip>
              <el-tooltip content="价格历史" placement="top">
                <el-button type="info" circle size="small" @click="showPriceHistory(row)">
                  <el-icon><TrendCharts /></el-icon>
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

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 移动端卡片列表 -->
    <div class="mobile-card-list mobile-only">
      <!-- 移动端批量操作栏 -->
      <div v-if="selectedMaterials.length > 0" class="mobile-batch-bar">
        <div class="mobile-batch-info">
          <el-checkbox 
            :model-value="isAllSelected" 
            @change="toggleSelectAll"
            size="large"
          >
            已选 {{ selectedMaterials.length }} 项
          </el-checkbox>
        </div>
        <el-button type="warning" size="small" @click="openBatchCategoryDialog">
          <el-icon><FolderOpened /></el-icon>
          修改分类
        </el-button>
      </div>
      <div
        v-for="row in paginatedMaterials"
        :key="row.id"
        class="mobile-material-card"
        :class="{ selected: isSelected(row) }"
      >
        <div class="mobile-card-checkbox" @click.stop="toggleSelection(row)">
          <el-checkbox :model-value="isSelected(row)" size="large" />
        </div>
        <div class="mobile-card-content" @click="handleEdit(row)">
          <div class="mobile-card-header">
            <div class="mobile-card-title">
              <span class="mobile-material-name">{{ row.name }}</span>
              <el-tag :type="getCategoryType(row.category)" size="small" effect="light" class="mobile-category-tag">
                {{ getCategoryLabel(row.category) }}
              </el-tag>
            </div>
            <div class="mobile-card-code">{{ row.id }}</div>
          </div>

          <div class="mobile-card-body">
            <div class="mobile-info-row">
              <div class="mobile-info-item">
                <span class="mobile-info-label">采购单价</span>
                <span class="mobile-info-value price-highlight">¥{{ (Number(row.purchasePrice) || 0).toFixed(4) }}</span>
              </div>
              <div class="mobile-info-item">
                <span class="mobile-info-label">单位</span>
                <span class="mobile-info-value">{{ row.unit }}</span>
              </div>
            </div>

            <div class="mobile-info-row">
              <div class="mobile-info-item">
                <span class="mobile-info-label">整件采购</span>
                <span class="mobile-info-value">¥{{ (Number(row.bulkPurchasePrice) || 0).toFixed(2) }}/{{ row.bulkUnit || '件' }}</span>
              </div>
              <div class="mobile-info-item">
                <span class="mobile-info-label">数量</span>
                <span class="mobile-info-value">{{ Number(row.bulkQuantity) || 0 }} {{ row.unit }}</span>
              </div>
            </div>

            <div class="mobile-info-row">
              <div class="mobile-info-item">
                <span class="mobile-info-label">出成率</span>
                <div class="mobile-yield-rate">
                  <el-progress
                    :percentage="Number(row.yieldRate) || 0"
                    :color="getYieldColor(Number(row.yieldRate) || 0)"
                    :show-text="true"
                    :stroke-width="6"
                    class="mobile-progress"
                  />
                </div>
              </div>
              <div class="mobile-info-item">
                <span class="mobile-info-label">模式</span>
                <el-tag
                  :type="row.priceCalcMode === 'auto' ? 'success' : 'warning'"
                  size="small"
                  effect="light"
                >
                  {{ row.priceCalcMode === 'auto' ? '自动' : '手动' }}
                </el-tag>
              </div>
            </div>

            <div v-if="row.supplier" class="mobile-info-row">
              <div class="mobile-info-item full-width">
                <span class="mobile-info-label">供应商</span>
                <span class="mobile-info-value">{{ row.supplier }}</span>
              </div>
            </div>
          </div>

          <div class="mobile-card-footer">
            <el-button type="primary" size="small" @click.stop="handleEdit(row)">
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
            <el-button type="info" size="small" @click.stop="showPriceHistory(row)">
              <el-icon><TrendCharts /></el-icon>
              历史
            </el-button>
            <el-button type="danger" size="small" @click.stop="handleDelete(row)">
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </div>
        </div>
      </div>

      <!-- 移动端分页 -->
      <div class="mobile-pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[5, 10, 20]"
          :total="total"
          layout="prev, pager, next"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <!-- 桌面端新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑原料' : '新增原料'"
      width="750px"
      destroy-on-close
      class="material-dialog desktop-only"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="130px"
        class="material-form"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="物料编码" prop="id">
              <el-input v-model="form.id" placeholder="如：BLJ00018" :disabled="isEdit">
                <template #prefix>
                  <el-icon><Document /></el-icon>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="原料名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入原料名称">
                <template #prefix>
                  <el-icon><Box /></el-icon>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="分类" prop="category">
              <el-select v-model="form.category" placeholder="请选择分类" style="width: 100%;">
                <el-option
                  v-for="cat in effectiveCategories"
                  :key="cat.value"
                  :label="cat.label"
                  :value="cat.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="使用单位" prop="unit">
              <el-input v-model="form.unit" placeholder="如：g、kg、个、升、毫升">
                <template #prefix>
                  <el-icon><ScaleToOriginal /></el-icon>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">
          <el-icon><Money /></el-icon>
          价格信息
          <el-tag 
            :type="form.priceCalcMode === 'auto' ? 'success' : 'warning'" 
            size="small" 
            style="margin-left: 10px;"
          >
            {{ form.priceCalcMode === 'auto' ? '自动计算模式' : '手动输入模式' }}
          </el-tag>
        </el-divider>

        <!-- 计算模式切换 -->
        <el-form-item label="计算模式">
          <el-radio-group v-model="form.priceCalcMode" @change="handleCalcModeChange">
            <el-radio-button label="auto">
              <el-icon><Edit /></el-icon>
              自动计算
            </el-radio-button>
            <el-radio-button label="manual">
              <el-icon><EditPen /></el-icon>
              手动输入
            </el-radio-button>
          </el-radio-group>
          <span class="mode-hint">
            {{ form.priceCalcMode === 'auto' ? '根据整件采购价和数量自动计算采购单价' : '直接输入采购单价，不参与自动计算' }}
          </span>
        </el-form-item>

        <!-- 整件采购信息 -->
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="整件采购价" prop="bulkPurchasePrice">
              <el-input-number
                v-model="form.bulkPurchasePrice"
                :precision="2"
                :step="1"
                :min="0"
                style="width: 100%;"
                @change="onBulkPriceChange"
                placeholder="元"
              >
                <template #prefix>¥</template>
              </el-input-number>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="整件单位" prop="bulkUnit">
              <el-input 
                v-model="form.bulkUnit" 
                placeholder="如：箱、袋、桶、件"
                @change="onBulkUnitChange"
              >
                <template #prefix>
                  <el-icon><Goods /></el-icon>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="整件数量" prop="bulkQuantity">
              <el-input-number
                v-model="form.bulkQuantity"
                :precision="2"
                :step="1"
                :min="0.01"
                style="width: 100%;"
                @change="onBulkQuantityChange"
                :disabled="form.priceCalcMode === 'manual'"
              >
                <template #suffix>{{ form.unit || '个' }}</template>
              </el-input-number>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="采购单价" prop="purchasePrice">
              <el-input-number
                v-model="form.purchasePrice"
                :precision="4"
                :step="0.01"
                :min="0"
                style="width: 100%;"
                :disabled="form.priceCalcMode === 'auto'"
                @change="onPurchasePriceChange"
              >
                <template #prefix>¥</template>
                <template #suffix>/{{ form.unit || '个' }}</template>
              </el-input-number>
            </el-form-item>
          </el-col>
        </el-row>

        <!-- 计算公式提示（仅在自动模式下显示） -->
        <el-form-item v-if="form.priceCalcMode === 'auto'">
          <div class="calc-formula">
            <el-icon><InfoFilled /></el-icon>
            <span class="formula-text">
              计算公式：¥{{ (form.bulkPurchasePrice || 0).toFixed(2) }} / {{ form.bulkUnit || '件' }} ÷ {{ form.bulkQuantity || 0 }} {{ form.unit || '个' }} = 
              <strong class="result">¥{{ (form.purchasePrice || 0).toFixed(4) }}</strong> /{{ form.unit || '个' }}
            </span>
          </div>
        </el-form-item>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="出成率" prop="yieldRate">
              <el-input-number
                v-model="form.yieldRate"
                :precision="2"
                :step="1"
                :min="0"
                :max="100"
                style="width: 100%;"
              >
                <template #suffix>%</template>
              </el-input-number>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="供应商">
              <el-input v-model="form.supplier" placeholder="请输入供应商（可选）">
                <template #prefix>
                  <el-icon><OfficeBuilding /></el-icon>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="备注">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="3"
            placeholder="请输入备注（可选）"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit" :loading="submitLoading">
            <el-icon><Check /></el-icon>
            确定
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 移动端编辑抽屉 -->
    <el-drawer
      v-model="mobileEditDrawerVisible"
      :title="isEdit ? '编辑原料' : '新增原料'"
      size="100%"
      :with-header="true"
      class="mobile-edit-drawer"
      destroy-on-close
    >
      <div class="mobile-edit-content">
        <!-- 物料信息卡片 -->
        <div class="mobile-form-card">
          <div class="mobile-card-section-title">
            <el-icon><Document /></el-icon>
            基本信息
          </div>
          <div class="mobile-form-item">
            <label class="mobile-form-label">物料编码 <span v-if="!isEdit" class="required">*</span></label>
            <el-input 
              v-model="form.id" 
              placeholder="如：BLJ00018" 
              :disabled="isEdit"
              size="large"
            />
          </div>
          <div class="mobile-form-item">
            <label class="mobile-form-label">原料名称 <span class="required">*</span></label>
            <el-input v-model="form.name" placeholder="请输入原料名称" size="large" />
          </div>
          <div class="mobile-form-row">
            <div class="mobile-form-item half">
              <label class="mobile-form-label">分类 <span class="required">*</span></label>
              <el-select v-model="form.category" placeholder="请选择" size="large" style="width: 100%;">
                <el-option
                  v-for="cat in effectiveCategories"
                  :key="cat.value"
                  :label="cat.label"
                  :value="cat.value"
                />
              </el-select>
            </div>
            <div class="mobile-form-item half">
              <label class="mobile-form-label">使用单位 <span class="required">*</span></label>
              <el-input v-model="form.unit" placeholder="如：g、kg" size="large" />
            </div>
          </div>
        </div>

        <!-- 价格信息卡片 -->
        <div class="mobile-form-card">
          <div class="mobile-card-section-title">
            <el-icon><Money /></el-icon>
            价格信息
            <el-tag 
              :type="form.priceCalcMode === 'auto' ? 'success' : 'warning'" 
              size="small" 
              class="mode-tag"
            >
              {{ form.priceCalcMode === 'auto' ? '自动' : '手动' }}
            </el-tag>
          </div>
          
          <!-- 计算模式切换 -->
          <div class="mobile-form-item">
            <label class="mobile-form-label">计算模式</label>
            <div class="mobile-mode-switch">
              <div 
                class="mode-option" 
                :class="{ active: form.priceCalcMode === 'auto' }"
                @click="handleCalcModeChange('auto')"
              >
                <el-icon><Edit /></el-icon>
                <span>自动计算</span>
              </div>
              <div 
                class="mode-option" 
                :class="{ active: form.priceCalcMode === 'manual' }"
                @click="handleCalcModeChange('manual')"
              >
                <el-icon><EditPen /></el-icon>
                <span>手动输入</span>
              </div>
            </div>
            <div class="mobile-mode-hint">
              {{ form.priceCalcMode === 'auto' ? '根据整件采购价和数量自动计算' : '直接输入采购单价' }}
            </div>
          </div>

          <!-- 整件采购信息 -->
          <div class="mobile-form-row">
            <div class="mobile-form-item half">
              <label class="mobile-form-label">整件采购价 <span class="required">*</span></label>
              <el-input-number
                v-model="form.bulkPurchasePrice"
                :precision="2"
                :step="1"
                :min="0"
                style="width: 100%;"
                @change="onBulkPriceChange"
                placeholder="元"
                size="large"
              >
                <template #prefix>¥</template>
              </el-input-number>
            </div>
            <div class="mobile-form-item half">
              <label class="mobile-form-label">整件单位 <span class="required">*</span></label>
              <el-input 
                v-model="form.bulkUnit" 
                placeholder="如：箱、袋"
                @change="onBulkUnitChange"
                size="large"
              />
            </div>
          </div>

          <div class="mobile-form-row">
            <div class="mobile-form-item half">
              <label class="mobile-form-label">整件数量 <span v-if="form.priceCalcMode === 'auto'" class="required">*</span></label>
              <el-input-number
                v-model="form.bulkQuantity"
                :precision="2"
                :step="1"
                :min="0.01"
                style="width: 100%;"
                @change="onBulkQuantityChange"
                :disabled="form.priceCalcMode === 'manual'"
                placeholder="数量"
                size="large"
              >
                <template #suffix>{{ form.unit || '个' }}</template>
              </el-input-number>
            </div>
            <div class="mobile-form-item half">
              <label class="mobile-form-label">采购单价 <span v-if="form.priceCalcMode === 'manual'" class="required">*</span></label>
              <el-input-number
                v-model="form.purchasePrice"
                :precision="4"
                :step="0.01"
                :min="0"
                style="width: 100%;"
                :disabled="form.priceCalcMode === 'auto'"
                @change="onPurchasePriceChange"
                placeholder="单价"
                size="large"
              >
                <template #prefix>¥</template>
              </el-input-number>
            </div>
          </div>

          <!-- 计算公式提示 -->
          <div v-if="form.priceCalcMode === 'auto'" class="mobile-calc-formula">
            <el-icon><InfoFilled /></el-icon>
            <div class="formula-content">
              <div class="formula-line">
                ¥{{ (form.bulkPurchasePrice || 0).toFixed(2) }} ÷ {{ form.bulkQuantity || 0 }}{{ form.unit || '个' }}
              </div>
              <div class="formula-result">
                = <strong>¥{{ (form.purchasePrice || 0).toFixed(4) }}</strong>/{{ form.unit || '个' }}
              </div>
            </div>
          </div>
        </div>

        <!-- 其他信息卡片 -->
        <div class="mobile-form-card">
          <div class="mobile-card-section-title">
            <el-icon><ScaleToOriginal /></el-icon>
            其他信息
          </div>
          <div class="mobile-form-row">
            <div class="mobile-form-item half">
              <label class="mobile-form-label">出成率 <span class="required">*</span></label>
              <el-input-number
                v-model="form.yieldRate"
                :precision="2"
                :step="1"
                :min="0"
                :max="100"
                style="width: 100%;"
                placeholder="百分比"
                size="large"
              >
                <template #suffix>%</template>
              </el-input-number>
            </div>
            <div class="mobile-form-item half">
              <label class="mobile-form-label">供应商</label>
              <el-input v-model="form.supplier" placeholder="可选" size="large" />
            </div>
          </div>
          <div class="mobile-form-item">
            <label class="mobile-form-label">备注</label>
            <el-input
              v-model="form.remark"
              type="textarea"
              :rows="3"
              placeholder="请输入备注（可选）"
              size="large"
            />
          </div>
        </div>
      </div>

      <!-- 底部操作按钮 -->
      <template #footer>
        <div class="mobile-drawer-footer">
          <el-button size="large" @click="mobileEditDrawerVisible = false" class="footer-btn">取消</el-button>
          <el-button type="primary" size="large" @click="handleMobileSubmit" :loading="submitLoading" class="footer-btn">
            <el-icon><Check /></el-icon>
            保存
          </el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 桌面端价格变更历史对话框 -->
    <el-dialog
      v-model="historyDialogVisible"
      title="采购价格变更历史"
      width="900px"
      destroy-on-close
      class="history-dialog desktop-only"
    >
      <div v-if="currentMaterial" class="history-header">
        <div class="history-material">
          <el-avatar :size="48" :icon="Box" class="material-avatar" />
          <div class="material-info">
            <h4>{{ currentMaterial.name }}</h4>
            <p>{{ currentMaterial.id }}</p>
          </div>
        </div>
        <el-tag type="info" size="large" effect="plain">
          当前单价: ¥{{ currentMaterial.purchasePrice.toFixed(4) }}
        </el-tag>
      </div>
      
      <el-table :data="priceHistoryList" v-loading="historyLoading" stripe>
        <el-table-column prop="timestamp" label="变更时间" width="180">
          <template #default="{ row }">
            <div class="time-cell">
              <el-icon><Clock /></el-icon>
              <span>{{ formatDateTime(row.timestamp) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="operator" label="操作人" width="100">
          <template #default="{ row }">
            <el-tag size="small" effect="plain">{{ row.operator }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="整件采购价" width="160">
          <template #default="{ row }">
            <div class="price-change">
              <span class="old-price">¥{{ (row.oldBulkPurchasePrice || 0).toFixed(2) }}</span>
              <el-icon><ArrowRight /></el-icon>
              <span class="new-price">¥{{ (row.newBulkPurchasePrice || 0).toFixed(2) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="整件数量" width="140">
          <template #default="{ row }">
            <div class="price-change">
              <span class="old-price">{{ row.oldBulkQuantity || row.bulkQuantity || '-' }}</span>
              <el-icon><ArrowRight /></el-icon>
              <span class="new-price">{{ row.newBulkQuantity || row.bulkQuantity || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="采购单价" width="160">
          <template #default="{ row }">
            <div class="price-change">
              <span class="old-price">¥{{ (row.oldPurchasePrice || 0).toFixed(4) }}</span>
              <el-icon><ArrowRight /></el-icon>
              <span class="new-price" :class="{ up: row.newPurchasePrice > row.oldPurchasePrice, down: row.newPurchasePrice < row.oldPurchasePrice }">
                ¥{{ (row.newPurchasePrice || 0).toFixed(4) }}
              </span>
            </div>
          </template>
        </el-table-column>
      </el-table>
      
      <div class="pagination-wrapper">
        <el-pagination
          v-if="historyTotal > 0"
          v-model:current-page="historyPage"
          v-model:page-size="historyPageSize"
          :total="historyTotal"
          layout="total, prev, pager, next"
          @current-change="loadPriceHistory"
        />
      </div>
    </el-dialog>

    <!-- 移动端价格历史抽屉 -->
    <el-drawer
      v-model="mobileHistoryDrawerVisible"
      title="价格变更历史"
      size="100%"
      :with-header="true"
      class="mobile-history-drawer"
      destroy-on-close
    >
      <!-- 原料信息头部 -->
      <div v-if="currentMaterial" class="mobile-history-header">
        <div class="mobile-history-material">
          <div class="mobile-material-icon">
            <el-icon><Box /></el-icon>
          </div>
          <div class="mobile-material-info">
            <div class="mobile-material-name">{{ currentMaterial.name }}</div>
            <div class="mobile-material-code">{{ currentMaterial.id }}</div>
          </div>
        </div>
        <div class="mobile-current-price">
          <span class="price-label">当前单价</span>
          <span class="price-value">¥{{ currentMaterial.purchasePrice.toFixed(4) }}</span>
        </div>
      </div>

      <!-- 历史记录卡片列表 -->
      <div class="mobile-history-list" v-loading="historyLoading">
        <div 
          v-for="(row, index) in priceHistoryList" 
          :key="index"
          class="mobile-history-card"
        >
          <!-- 卡片头部：时间和操作人 -->
          <div class="mobile-history-card-header">
            <div class="history-time">
              <el-icon><Clock /></el-icon>
              <span>{{ formatDateTime(row.timestamp) }}</span>
            </div>
            <el-tag size="small" effect="plain" class="operator-tag">{{ row.operator }}</el-tag>
          </div>

          <!-- 卡片主体：价格变化 -->
          <div class="mobile-history-card-body">
            <!-- 整件采购价 -->
            <div class="history-item">
              <span class="item-label">整件采购价</span>
              <div class="item-change">
                <span class="old-value">¥{{ (row.oldBulkPurchasePrice || 0).toFixed(2) }}</span>
                <el-icon class="arrow-icon"><ArrowRight /></el-icon>
                <span class="new-value">¥{{ (row.newBulkPurchasePrice || 0).toFixed(2) }}</span>
              </div>
            </div>

            <!-- 整件数量 -->
            <div class="history-item">
              <span class="item-label">整件数量</span>
              <div class="item-change">
                <span class="old-value">{{ (row as any).oldBulkQuantity || (row as any).bulkQuantity || '-' }}</span>
                <el-icon class="arrow-icon"><ArrowRight /></el-icon>
                <span class="new-value">{{ (row as any).newBulkQuantity || (row as any).bulkQuantity || '-' }}</span>
              </div>
            </div>

            <!-- 采购单价 -->
            <div class="history-item highlight">
              <span class="item-label">采购单价</span>
              <div class="item-change">
                <span class="old-value">¥{{ (row.oldPurchasePrice || 0).toFixed(4) }}</span>
                <el-icon class="arrow-icon"><ArrowRight /></el-icon>
                <span 
                  class="new-value" 
                  :class="{ 
                    'price-up': row.newPurchasePrice > row.oldPurchasePrice, 
                    'price-down': row.newPurchasePrice < row.oldPurchasePrice 
                  }"
                >
                  ¥{{ (row.newPurchasePrice || 0).toFixed(4) }}
                </span>
              </div>
            </div>

            <!-- 价格变化指示 -->
            <div 
              v-if="row.newPurchasePrice !== row.oldPurchasePrice" 
              class="price-change-indicator"
              :class="{ 'up': row.newPurchasePrice > row.oldPurchasePrice, 'down': row.newPurchasePrice < row.oldPurchasePrice }"
            >
              <el-icon v-if="row.newPurchasePrice > row.oldPurchasePrice"><ArrowUp /></el-icon>
              <el-icon v-else><ArrowDown /></el-icon>
              <span>{{ ((row.newPurchasePrice - row.oldPurchasePrice) / row.oldPurchasePrice * 100).toFixed(1) }}%</span>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <el-empty v-if="priceHistoryList.length === 0 && !historyLoading" description="暂无价格变更记录" />
      </div>

      <!-- 分页 -->
      <div v-if="historyTotal > 0" class="mobile-history-pagination">
        <el-pagination
          v-model:current-page="historyPage"
          v-model:page-size="historyPageSize"
          :total="historyTotal"
          layout="prev, pager, next"
          @current-change="loadPriceHistory"
        />
      </div>
    </el-drawer>

    <!-- 分类管理对话框 -->
    <el-dialog
      v-model="categoryManagerVisible"
      title="分类管理"
      width="400px"
      destroy-on-close
      class="category-manager-dialog"
    >
      <div class="category-manager-content">
        <div class="category-manager-tip">
          <el-icon><InfoFilled /></el-icon>
          <span>管理原料分类，可以修改分类名称或添加新分类</span>
        </div>
        <div class="category-list">
          <div
            v-for="(cat, index) in editingCategories"
            :key="cat.value"
            class="category-item"
          >
            <div class="category-inputs">
              <el-input
                v-model="cat.label"
                placeholder="分类名称"
                size="default"
                style="flex: 1;"
              />
            </div>
            <el-button 
              type="danger" 
              circle 
              size="small"
              @click="removeCategory(index)"
              :disabled="materials.some(m => m.category === cat.value)"
            >
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>
        </div>
        <el-button 
          type="primary" 
          plain 
          @click="addNewCategory"
          class="add-category-btn"
        >
          <el-icon><Plus /></el-icon>
          添加分类
        </el-button>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="categoryManagerVisible = false">取消</el-button>
          <el-button type="primary" @click="saveCategories">
            <el-icon><Check /></el-icon>
            保存
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 批量修改分类对话框 -->
    <el-dialog
      v-model="batchCategoryDialogVisible"
      title="批量修改原料分类"
      width="500px"
      destroy-on-close
      class="batch-category-dialog"
    >
      <div class="batch-category-content">
        <div class="batch-info">
          <el-icon><InfoFilled /></el-icon>
          <span>已选择 <strong>{{ selectedMaterials.length }}</strong> 个原料</span>
        </div>
        <el-form label-width="100px">
          <el-form-item label="目标分类">
            <el-select v-model="targetCategory" placeholder="请选择分类" style="width: 100%;">
              <el-option
                v-for="cat in effectiveCategories"
                :key="cat.value"
                :label="cat.label"
                :value="cat.value"
              />
            </el-select>
          </el-form-item>
        </el-form>
        <div class="selected-materials-preview">
          <div class="preview-title">待修改的原料：</div>
          <div class="preview-list">
            <el-tag 
              v-for="material in selectedMaterials.slice(0, 10)" 
              :key="material.id"
              size="small"
              effect="light"
              class="preview-tag"
            >
              {{ material.name }}
            </el-tag>
            <el-tag v-if="selectedMaterials.length > 10" size="small" type="info">
              +{{ selectedMaterials.length - 10 }} 更多
            </el-tag>
          </div>
        </div>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="batchCategoryDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmBatchUpdateCategory" :loading="batchUpdateLoading">
            <el-icon><Check /></el-icon>
            确定修改
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import {
  Plus,
  Search,
  InfoFilled,
  Box,
  Document,
  Money,
  TrendCharts,
  Refresh,
  Download,
  Edit,
  Delete,
  OfficeBuilding,
  ScaleToOriginal,
  Clock,
  ArrowRight,
  Check,
  FolderOpened,
  EditPen,
  Goods,
  ArrowUp,
  ArrowDown,
  Setting
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useMaterialsStore } from '@/stores/materials'
import { useProductsStore } from '@/stores/products'
import { useOperationLogsStore } from '@/stores/operationLogs'
import { MATERIAL_CATEGORIES, PRICE_CALC_MODES } from '@/types'
import { materialApi } from '@/api'
import type { Material, MaterialPriceHistory } from '@/types'
import * as XLSX from 'xlsx'

const materialsStore = useMaterialsStore()
const productsStore = useProductsStore()
const operationLogsStore = useOperationLogsStore()

const loading = ref(false)
const submitLoading = ref(false)
const searchQuery = ref('')
const categoryFilter = ref('')
const sortField = ref('')
const sortOrder = ref('')
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref()
const tableRef = ref()
const materials = ref<Material[]>([])

// 批量选择相关
const selectedMaterials = ref<Material[]>([])
const batchCategoryDialogVisible = ref(false)
const targetCategory = ref('')
const batchUpdateLoading = ref(false)

// 分类管理相关
const categoryManagerVisible = ref(false)
const editingCategories = ref<{value: string, label: string, isNew?: boolean}[]>([])
const categoriesList = ref<{value: string, label: string}[]>([])

// 分页
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 表单数据
const form = ref<Partial<Material>>({
  id: '',
  name: '',
  category: '',
  unit: '',
  purchasePrice: 0,
  yieldRate: 100,
  supplier: '',
  remark: '',
  bulkPurchasePrice: 0,
  bulkQuantity: 0,
  bulkUnit: '件',
  priceCalcMode: 'auto'
})

// 保存手动输入的采购单价（用于模式切换时恢复）
const manualPurchasePrice = ref(0)

// 表单验证规则
const rules = {
  id: [{ required: true, message: '请输入物料编码', trigger: 'blur' }],
  name: [{ required: true, message: '请输入原料名称', trigger: 'blur' }],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  unit: [{ required: true, message: '请输入使用单位', trigger: 'blur' }],
  bulkPurchasePrice: [
    { required: true, message: '请输入整件采购价', trigger: 'blur' },
    { type: 'number', min: 0, message: '整件采购价不能为负数', trigger: 'blur' }
  ],
  bulkUnit: [
    { required: true, message: '请输入整件单位', trigger: 'blur' }
  ],
  bulkQuantity: [
    { 
      required: true, 
      validator: (rule: any, value: any, callback: any) => {
        if (form.value.priceCalcMode === 'auto') {
          if (value === undefined || value === null || value <= 0) {
            callback(new Error('自动计算模式下，整件数量必须大于0'))
          } else {
            callback()
          }
        } else {
          callback()
        }
      },
      trigger: 'blur' 
    }
  ],
  purchasePrice: [
    { 
      required: true, 
      validator: (rule: any, value: any, callback: any) => {
        if (form.value.priceCalcMode === 'manual') {
          if (value === undefined || value === null || value < 0) {
            callback(new Error('手动输入模式下，采购单价不能为空'))
          } else {
            callback()
          }
        } else {
          callback()
        }
      },
      trigger: 'blur' 
    }
  ]
}

// 价格历史相关
const historyDialogVisible = ref(false)
const historyLoading = ref(false)
const currentMaterial = ref<Material | null>(null)
const priceHistoryList = ref<MaterialPriceHistory[]>([])
const historyPage = ref(1)
const historyPageSize = ref(10)
const historyTotal = ref(0)

// 移动端抽屉显示控制
const mobileEditDrawerVisible = ref(false)
const mobileHistoryDrawerVisible = ref(false)

// 检测是否为移动设备
const isMobile = () => {
  return window.innerWidth <= 768
}

// 统计数据
const avgYieldRate = computed(() => {
  if (materials.value.length === 0) return 0
  const total = materials.value.reduce((sum, m) => sum + (m.yieldRate || 0), 0)
  return (total / materials.value.length).toFixed(1)
})

const avgPrice = computed(() => {
  if (materials.value.length === 0) return '0.00'
  const total = materials.value.reduce((sum, m) => sum + (m.purchasePrice || 0), 0)
  return (total / materials.value.length).toFixed(2)
})

const categoryCount = computed(() => {
  const categories = new Set(materials.value.map(m => m.category))
  return categories.size
})

// 从API获取原料列表
const fetchMaterials = async () => {
  loading.value = true
  try {
    const params: any = {
      keyword: searchQuery.value,
      category: categoryFilter.value,
      page: currentPage.value,
      pageSize: pageSize.value
    }
    if (sortField.value) {
      params.sortField = sortField.value
      params.sortOrder = sortOrder.value || 'asc'
    }
    const res = await materialApi.getList(params)
    if (res.code === 200) {
      const data = res.data as any
      materials.value = data.list || data
      total.value = data.total || data.length || 0
    }
  } catch (error) {
    console.error('❌ 获取原料列表失败:', error)
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

// 过滤后的原料列表
const filteredMaterials = computed(() => {
  return [...materials.value]
})

// 分页后的原料列表
const paginatedMaterials = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredMaterials.value.slice(start, end)
})

// 页面加载时获取数据
onMounted(() => {
  fetchMaterials()
  fetchCategories()
})

// 获取分类列表
const fetchCategories = async () => {
  try {
    const res = await materialApi.getCategories()
    if (res.code === 200) {
      categoriesList.value = res.data
    }
  } catch (error) {
    console.error('获取分类列表失败:', error)
  }
}

// 获取分类标签
const getCategoryLabel = (value: string) => {
  const cat = categoriesList.value.find(c => c.value === value)
  return cat?.label || value
}

// 计算属性：如果categoriesList为空，使用默认值
const effectiveCategories = computed(() => {
  if (categoriesList.value.length > 0) {
    return categoriesList.value
  }
  // 返回默认分类
  return [
    { value: 'meat', label: '肉类' },
    { value: 'vegetable', label: '蔬菜' },
    { value: 'seasoning', label: '调料' },
    { value: 'packaging', label: '包装' },
    { value: 'other', label: '其他' }
  ]
})

const getCategoryType = (value: string) => {
  const typeMap: Record<string, string> = {
    'meat': 'danger',
    'vegetable': 'success',
    'seasoning': 'warning',
    'packaging': 'info',
    'other': 'info'
  }
  return typeMap[value] || 'info'
}

const getYieldColor = (rate: number) => {
  if (rate >= 90) return '#10b981'
  if (rate >= 70) return '#f59e0b'
  return '#ef4444'
}

const handleSearch = () => {
  currentPage.value = 1
  fetchMaterials()
}

const handleSortFieldChange = (val: string) => {
  sortField.value = val || ''
  sortOrder.value = val ? 'asc' : ''
  currentPage.value = 1
  fetchMaterials()
}

const resetFilter = () => {
  searchQuery.value = ''
  categoryFilter.value = ''
  sortField.value = ''
  sortOrder.value = ''
  currentPage.value = 1
  fetchMaterials()
}

const exportData = () => {
  // 导出数据逻辑
  try {
    // 准备导出数据（使用过滤后的数据）
    const exportList = filteredMaterials.value.map(material => ({
      '物料编码': material.id,
      '原料名称': material.name,
      '分类': getCategoryLabel(material.category),
      '使用单位': material.unit,
      '整件采购价': material.bulkPurchasePrice,
      '整件单位': material.bulkUnit || '件',
      '整件数量': material.bulkQuantity,
      '采购单价': material.purchasePrice,
      '出成率(%)': material.yieldRate,
      '供应商': material.supplier || '',
      '计算模式': material.priceCalcMode === 'auto' ? '自动计算' : '手动输入',
      '备注': material.remark || ''
    }))

    if (exportList.length === 0) {
      ElMessage.warning('没有可导出的数据')
      return
    }

    // 创建工作表
    const ws = XLSX.utils.json_to_sheet(exportList)

    // 设置列宽
    const colWidths = [
      { wch: 15 }, // 物料编码
      { wch: 20 }, // 原料名称
      { wch: 12 }, // 分类
      { wch: 10 }, // 使用单位
      { wch: 12 }, // 整件采购价
      { wch: 10 }, // 整件单位
      { wch: 12 }, // 整件数量
      { wch: 12 }, // 采购单价
      { wch: 10 }, // 出成率
      { wch: 20 }, // 供应商
      { wch: 12 }, // 计算模式
      { wch: 30 }  // 备注
    ]
    ws['!cols'] = colWidths

    // 创建工作簿
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, '原料档案')

    // 生成文件名
    const now = new Date()
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
    const fileName = `原料档案_${dateStr}.xlsx`

    // 下载文件
    XLSX.writeFile(wb, fileName)

    ElMessage.success(`成功导出 ${exportList.length} 条原料数据`)

    // 记录操作日志
    operationLogsStore.addLog(
      'export',
      'material',
      `导出原料档案，共 ${exportList.length} 条数据`,
      '',
      fileName
    )
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败，请重试')
  }
}

const handleSizeChange = (val: number) => {
  pageSize.value = val
  fetchMaterials()
}

const handleCurrentChange = (val: number) => {
  currentPage.value = val
  fetchMaterials()
}

// 处理排序
const handleSortChange = ({ prop, order }: { prop: string; order: string }) => {
  sortField.value = prop || ''
  sortOrder.value = order === 'descending' ? 'desc' : order === 'ascending' ? 'asc' : ''
  fetchMaterials()
}

// 处理表格选择变化
const handleSelectionChange = (selection: Material[]) => {
  selectedMaterials.value = selection
}

// 判断是否已选择
const isSelected = (row: Material) => {
  return selectedMaterials.value.some(m => m.id === row.id)
}

// 切换选择状态（移动端）
const toggleSelection = (row: Material) => {
  const index = selectedMaterials.value.findIndex(m => m.id === row.id)
  if (index > -1) {
    selectedMaterials.value.splice(index, 1)
  } else {
    selectedMaterials.value.push(row)
  }
}

// 判断是否全选
const isAllSelected = computed(() => {
  if (filteredMaterials.value.length === 0) return false
  return filteredMaterials.value.every(row => isSelected(row))
})

// 切换全选（移动端）
const toggleSelectAll = () => {
  if (isAllSelected.value) {
    // 取消全选
    selectedMaterials.value = selectedMaterials.value.filter(
      m => !filteredMaterials.value.some(row => row.id === m.id)
    )
  } else {
    // 全选
    filteredMaterials.value.forEach(row => {
      if (!isSelected(row)) {
        selectedMaterials.value.push(row)
      }
    })
  }
}

// 打开批量修改分类对话框
const openBatchCategoryDialog = () => {
  if (selectedMaterials.value.length === 0) {
    ElMessage.warning('请先选择要修改的原料')
    return
  }
  targetCategory.value = ''
  batchCategoryDialogVisible.value = true
}

// 打开分类管理对话框
const openCategoryManager = () => {
  // 复制当前分类数据
  editingCategories.value = effectiveCategories.value.map(cat => ({ ...cat }))
  categoryManagerVisible.value = true
}

// 添加新分类
const addNewCategory = () => {
  const newValue = `custom_${Date.now()}`
  editingCategories.value.push({
    value: newValue,
    label: '新分类',
    isNew: true
  })
}

// 删除分类
const removeCategory = (index: number) => {
  const cat = editingCategories.value[index]
  // 检查是否有原料使用该分类
  const hasMaterials = materials.value.some(m => m.category === cat.value)
  if (hasMaterials) {
    ElMessage.warning(`该分类下还有原料，无法删除`)
    return
  }
  editingCategories.value.splice(index, 1)
}

// 保存分类管理
const saveCategories = async () => {
  // 验证分类数据
  for (const cat of editingCategories.value) {
    if (!cat.label.trim()) {
      ElMessage.error('分类名称不能为空')
      return
    }
    if (!cat.value.trim()) {
      ElMessage.error('分类编码不能为空')
      return
    }
  }
  
  // 检查是否有重复的分类编码
  const values = editingCategories.value.map(c => c.value)
  if (new Set(values).size !== values.length) {
    ElMessage.error('分类编码不能重复')
    return
  }
  
  try {
    // 调用API保存分类
    const res = await materialApi.saveCategories(editingCategories.value)
    if (res.code === 200) {
      ElMessage.success('分类保存成功')
      categoryManagerVisible.value = false
      // 刷新数据
      await fetchMaterials()
      await fetchCategories()
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (error) {
    console.error('保存分类失败:', error)
    ElMessage.error('保存分类失败')
  }
}

// 确认批量修改分类
const confirmBatchUpdateCategory = async () => {
  if (!targetCategory.value) {
    ElMessage.warning('请选择目标分类')
    return
  }
  
  batchUpdateLoading.value = true
  try {
    const ids = selectedMaterials.value.map(m => m.id)
    const res = await materialApi.batchUpdateCategory(ids, targetCategory.value)
    
    if (res.code === 200) {
      ElMessage.success(`成功修改 ${selectedMaterials.value.length} 个原料的分类`)
      
      // 记录操作日志
      operationLogsStore.addLog(
        'update',
        'material',
        `批量修改 ${selectedMaterials.value.length} 个原料的分类为 "${getCategoryLabel(targetCategory.value)}"`,
        ids.join(','),
        '批量修改分类',
        { ids, category: targetCategory.value }
      )
      
      // 清空选择并刷新数据
      selectedMaterials.value = []
      batchCategoryDialogVisible.value = false
      await fetchMaterials()
    } else {
      ElMessage.error(res.message || '修改失败')
    }
  } catch (error) {
    console.error('批量修改分类失败:', error)
    ElMessage.error('批量修改分类失败，请检查网络连接')
  } finally {
    batchUpdateLoading.value = false
  }
}

// 计算采购单价（自动计算模式）
const calculateUnitPrice = () => {
  if (form.value.priceCalcMode !== 'auto') return
  
  const bulkPrice = parseFloat(form.value.bulkPurchasePrice?.toString() || '0')
  const bulkQty = parseFloat(form.value.bulkQuantity?.toString() || '0')

  if (bulkQty > 0) {
    form.value.purchasePrice = Number((bulkPrice / bulkQty).toFixed(4))
  } else {
    form.value.purchasePrice = 0
  }
}

// 整件采购价变化
const onBulkPriceChange = () => {
  if (form.value.priceCalcMode === 'auto') {
    calculateUnitPrice()
  }
}

// 整件数量变化
const onBulkQuantityChange = () => {
  if (form.value.priceCalcMode === 'auto') {
    calculateUnitPrice()
  }
}

// 整件单位变化
const onBulkUnitChange = () => {
  // 单位变化时不需要重新计算，但可能需要更新显示
}

// 采购单价变化（手动模式）
const onPurchasePriceChange = (val: number) => {
  if (form.value.priceCalcMode === 'manual') {
    manualPurchasePrice.value = val
  }
}

// 计算模式切换
const handleCalcModeChange = (mode: 'auto' | 'manual') => {
  if (mode === 'auto') {
    // 切换到自动计算模式：根据整件采购价和数量重新计算
    calculateUnitPrice()
    ElMessage.info('已切换为自动计算模式，采购单价将根据整件信息自动计算')
  } else {
    // 切换到手动输入模式：保存当前自动计算的值作为手动输入的默认值
    manualPurchasePrice.value = form.value.purchasePrice || 0
    ElMessage.info('已切换为手动输入模式，请直接输入采购单价')
  }
  
  // 重新验证表单
  nextTick(() => {
    formRef.value?.clearValidate(['bulkQuantity', 'purchasePrice'])
  })
}

// 监听整件采购价和整件数量的变化（仅在自动模式下）
watch(() => form.value.bulkPurchasePrice, () => {
  if (form.value.priceCalcMode === 'auto') {
    calculateUnitPrice()
  }
})

watch(() => form.value.bulkQuantity, () => {
  if (form.value.priceCalcMode === 'auto') {
    calculateUnitPrice()
  }
})

const handleAdd = () => {
  isEdit.value = false
  form.value = {
    id: '',
    name: '',
    category: '',
    unit: '',
    purchasePrice: 0,
    yieldRate: 100,
    supplier: '',
    remark: '',
    bulkPurchasePrice: 0,
    bulkQuantity: 0,
    bulkUnit: '件',
    priceCalcMode: 'auto'
  }
  manualPurchasePrice.value = 0

  // 根据设备类型显示不同的编辑界面
  if (isMobile()) {
    mobileEditDrawerVisible.value = true
  } else {
    dialogVisible.value = true
  }
}

const handleEdit = async (row: Material) => {
  isEdit.value = true

  // 从后端重新获取完整数据，确保所有字段都正确加载
  try {
    const res = await materialApi.getById(row.id)
    if (res.code === 200 && res.data) {
      const material = res.data
      form.value = {
        ...material,
        priceCalcMode: material.priceCalcMode || 'auto',
        bulkUnit: material.bulkUnit || '件'
      }
      manualPurchasePrice.value = material.purchasePrice || 0
    } else {
      // 如果获取失败，使用列表中的数据
      form.value = {
        ...row,
        priceCalcMode: row.priceCalcMode || 'auto',
        bulkUnit: row.bulkUnit || '件'
      }
      manualPurchasePrice.value = row.purchasePrice || 0
    }
  } catch (error) {
    console.error('获取原料详情失败:', error)
    // 如果获取失败，使用列表中的数据
    form.value = {
      ...row,
      priceCalcMode: row.priceCalcMode || 'auto',
      bulkUnit: row.bulkUnit || '件'
    }
    manualPurchasePrice.value = row.purchasePrice || 0
  }

  // 根据设备类型显示不同的编辑界面
  if (isMobile()) {
    mobileEditDrawerVisible.value = true
  } else {
    dialogVisible.value = true
  }
}

// 显示价格变更历史
const showPriceHistory = async (row: Material) => {
  currentMaterial.value = row
  historyPage.value = 1
  await loadPriceHistory()

  // 根据设备类型显示不同的历史界面
  if (isMobile()) {
    mobileHistoryDrawerVisible.value = true
  } else {
    historyDialogVisible.value = true
  }
}

// 加载价格历史
const loadPriceHistory = async () => {
  if (!currentMaterial.value) return

  historyLoading.value = true
  try {
    const res = await materialApi.getPriceHistory(currentMaterial.value.id, {
      page: historyPage.value,
      pageSize: historyPageSize.value
    })
    if (res.code === 200) {
      priceHistoryList.value = res.data.list
      historyTotal.value = res.data.total
    }
  } catch (error) {
    console.error('❌ 获取价格历史失败:', error)
    ElMessage.error('获取价格历史失败')
  } finally {
    historyLoading.value = false
  }
}

// 格式化日期时间
const formatDateTime = (timestamp: number) => {
  const date = new Date(timestamp)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

const handleDelete = async (row: Material) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除原料 "${row.name}" 吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    const res = await materialApi.delete(row.id)
    if (res.code === 200) {
      materialsStore.deleteMaterial(row.id)

      operationLogsStore.addLog(
        'delete',
        'material',
        `删除原料 "${row.name}" (${row.id})`,
        row.id,
        row.name
      )

      fetchMaterials()
      ElMessage.success('删除成功')
    }
  } catch {
    // 用户取消
  }
}

// 执行提交操作（桌面端和移动端共用逻辑）
const executeSubmit = async () => {
  submitLoading.value = true
  try {
    // 根据计算模式处理
    if (form.value.priceCalcMode === 'auto') {
      calculateUnitPrice()
    }

    if (isEdit.value) {
      const currentMaterial = materials.value.find(m => m.id === form.value.id)
      const oldPrice = currentMaterial?.purchasePrice
      const oldBulkPrice = currentMaterial?.bulkPurchasePrice
      const oldBulkQty = currentMaterial?.bulkQuantity
      const oldCalcMode = currentMaterial?.priceCalcMode

      const res = await materialApi.update(form.value.id!, form.value)

      if (res.code === 200) {
        operationLogsStore.addLog(
          'update',
          'material',
          `修改原料 "${form.value.name}" (${form.value.id})`,
          form.value.id,
          form.value.name,
          {
            oldPrice,
            newPrice: form.value.purchasePrice,
            oldBulkPrice,
            newBulkPrice: form.value.bulkPurchasePrice,
            oldBulkQty,
            newBulkQty: form.value.bulkQuantity,
            oldCalcMode,
            newCalcMode: form.value.priceCalcMode
          }
        )

        await fetchMaterials()

        // 关闭对应的弹窗/抽屉
        dialogVisible.value = false
        mobileEditDrawerVisible.value = false

        if (oldPrice !== form.value.purchasePrice) {
          productsStore.syncAllProductCosts()
          ElMessage.success('修改成功，已同步更新所有关联产品成本')
        } else {
          ElMessage.success('修改成功')
        }
      } else {
        ElMessage.error(res.message || '修改失败')
      }
    } else {
      const res = await materialApi.create(form.value as Omit<Material, 'createdAt' | 'updatedAt'>)

      if (res.code === 200) {
        operationLogsStore.addLog(
          'create',
          'material',
          `新增原料 "${form.value.name}" (${form.value.id})`,
          form.value.id!,
          form.value.name
        )

        await fetchMaterials()
        ElMessage.success('新增成功')
        dialogVisible.value = false
        mobileEditDrawerVisible.value = false
      } else {
        ElMessage.error(res.message || '新增失败')
      }
    }
  } catch (error: any) {
    console.error('提交失败:', error)
    ElMessage.error(error.message || '操作失败，请检查网络连接')
  } finally {
    submitLoading.value = false
  }
}

// 桌面端提交
const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid: boolean) => {
    if (!valid) return
    await executeSubmit()
  })
}

// 移动端提交（简化验证）
const handleMobileSubmit = async () => {
  // 基础验证
  if (!form.value.id) {
    ElMessage.error('请输入物料编码')
    return
  }
  if (!form.value.name) {
    ElMessage.error('请输入原料名称')
    return
  }
  if (!form.value.category) {
    ElMessage.error('请选择分类')
    return
  }
  if (!form.value.unit) {
    ElMessage.error('请输入使用单位')
    return
  }
  if (form.value.bulkPurchasePrice === undefined || form.value.bulkPurchasePrice < 0) {
    ElMessage.error('请输入整件采购价')
    return
  }
  if (!form.value.bulkUnit) {
    ElMessage.error('请输入整件单位')
    return
  }
  if (form.value.priceCalcMode === 'auto' && (!form.value.bulkQuantity || form.value.bulkQuantity <= 0)) {
    ElMessage.error('自动计算模式下，整件数量必须大于0')
    return
  }
  if (form.value.priceCalcMode === 'manual' && (form.value.purchasePrice === undefined || form.value.purchasePrice < 0)) {
    ElMessage.error('手动输入模式下，请输入采购单价')
    return
  }
  if (form.value.yieldRate === undefined || form.value.yieldRate < 0 || form.value.yieldRate > 100) {
    ElMessage.error('请输入有效的出成率（0-100）')
    return
  }

  await executeSubmit()
}
</script>

<style scoped>
.materials-page {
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

/* 批量修改按钮 - 橙色主题 */
.btn-batch {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
}

.btn-batch:hover {
  background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
}

.btn-batch .btn-icon-wrapper {
  background: rgba(255, 255, 255, 0.2);
}

/* 分类管理按钮 - 紫色主题 */
.btn-category {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
  color: white;
}

.btn-category:hover {
  background: linear-gradient(135deg, #a78bfa 0%, #8b5cf6 100%);
}

.btn-category .btn-icon-wrapper {
  background: rgba(255, 255, 255, 0.2);
}

.subtitle {
  margin: 4px 0 0 0;
  font-size: 14px;
  color: var(--slate-500);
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

.unit-text {
  color: var(--slate-500);
  font-size: 13px;
}

.bulk-info {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  justify-content: center;
  gap: 2px;
}

.bulk-price {
  font-weight: 600;
  color: #2563eb;
  font-size: 14px;
}

.bulk-price.price-highlight {
  color: #dc2626;
}

.bulk-detail {
  font-size: 12px;
  color: var(--slate-500);
}

.price-text {
  font-weight: 600;
  font-family: 'Monaco', 'Menlo', monospace;
}

.price-text.unit {
  color: #059669;
}

.price-text.unit.price-highlight {
  color: #dc2626;
}

.quantity-text {
  color: var(--slate-600);
  font-weight: 500;
}

.supplier-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--slate-600);
}

.supplier-cell .el-icon {
  color: var(--slate-400);
  font-size: 14px;
}

.empty-text {
  color: var(--slate-400);
}

.action-btns {
  display: flex;
  gap: 8px;
}

/* 移动端卡片列表样式 */
.mobile-card-list {
  display: none;
}

.mobile-material-card {
  background: white;
  border-radius: var(--radius-md);
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--slate-200);
  cursor: pointer;
  transition: all 0.2s ease;
}

.mobile-material-card:active {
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

.mobile-material-name {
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

.mobile-info-item.full-width {
  flex: 0 0 100%;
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

.mobile-yield-rate {
  width: 100%;
}

.mobile-progress :deep(.el-progress__text) {
  font-size: 11px;
  min-width: 30px;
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

/* 分页 */
.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  padding-top: 20px;
  border-top: 1px solid var(--slate-200);
  margin-top: 20px;
}

/* 对话框样式 */
.material-dialog :deep(.el-dialog__header) {
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.material-form :deep(.el-divider__text) {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: var(--slate-700);
}

.mode-hint {
  margin-left: 12px;
  font-size: 12px;
  color: var(--slate-500);
}

.calc-formula {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
  border-radius: var(--radius-sm);
  border: 1px solid #a7f3d0;
}

.calc-formula .el-icon {
  color: #059669;
  font-size: 16px;
}

.formula-text {
  font-size: 13px;
  color: var(--slate-600);
}

.formula-text .result {
  color: #059669;
  font-size: 14px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* 历史对话框 */
.history-dialog :deep(.el-dialog__header) {
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 16px;
  background: var(--slate-50);
  border-radius: var(--radius);
}

.history-material {
  display: flex;
  align-items: center;
  gap: 12px;
}

.material-avatar {
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  color: #2563eb;
}

.material-info h4 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--slate-800);
}

.material-info p {
  margin: 4px 0 0 0;
  font-size: 13px;
  color: var(--slate-500);
  font-family: 'Monaco', 'Menlo', monospace;
}

.time-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--slate-600);
}

.time-cell .el-icon {
  color: var(--slate-400);
  font-size: 14px;
}

.price-change {
  display: flex;
  align-items: center;
  gap: 8px;
}

.old-price {
  color: var(--slate-400);
  text-decoration: line-through;
  font-size: 13px;
}

.new-price {
  font-weight: 600;
  color: var(--slate-800);
}

.new-price.up {
  color: #ef4444;
}

.new-price.down {
  color: #10b981;
}

.price-change .el-icon {
  color: var(--slate-400);
  font-size: 12px;
}

/* 响应式 - 平板 */
@media (max-width: 1024px) {
  .materials-page {
    padding: 0;
  }

  .filter-actions {
    flex-wrap: wrap;
    gap: 8px;
  }

  .material-dialog :deep(.el-dialog) {
    width: 90% !important;
    max-width: 700px;
  }
}

/* 响应式 - 手机 */
@media (max-width: 768px) {
  .materials-page {
    padding: 0;
  }

  .page-actions {
    justify-content: stretch;
    margin-bottom: 16px;
  }

  .page-actions .el-button {
    width: 100%;
    padding: 14px 24px;
    font-size: 15px;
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
    padding-top: 16px;
    margin-top: 16px;
  }

  .pagination-wrapper :deep(.el-pagination) {
    justify-content: center;
    flex-wrap: wrap;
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

  .mobile-material-card {
    padding: 14px;
    margin-bottom: 10px;
  }

  .mobile-material-name {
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

  /* 对话框移动端优化 */
  .material-dialog :deep(.el-dialog) {
    width: 95% !important;
    max-width: none;
    margin: 10px auto;
  }

  .material-dialog :deep(.el-dialog__body) {
    padding: 16px;
    max-height: calc(80vh - 120px);
    overflow-y: auto;
  }

  .material-form :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  .material-form :deep(.el-form-item__label) {
    font-size: 13px;
  }

  .combo-item-row,
  .cost-item-row {
    flex-wrap: wrap;
    gap: 8px;
    padding: 10px;
  }

  .cost-name-input,
  .cost-amount-input,
  .period-select {
    width: 100%;
  }

  /* 历史对话框 */
  .history-dialog :deep(.el-dialog) {
    width: 95% !important;
    margin: 10px auto;
  }

  .history-dialog :deep(.el-dialog__body) {
    padding: 16px;
  }

  .history-header {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
    padding: 12px;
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

  .code-text {
    font-size: 11px;
  }

  .name-text {
    font-size: 12px;
  }

  .bulk-price {
    font-size: 12px;
  }

  .price-text {
    font-size: 12px;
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

.mobile-card-section-title .mode-tag {
  margin-left: auto;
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

/* 计算模式切换 */
.mobile-mode-switch {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
}

.mode-option {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 12px 16px;
  border-radius: 10px;
  border: 2px solid var(--slate-200);
  background: white;
  cursor: pointer;
  transition: all 0.2s ease;
}

.mode-option .el-icon {
  font-size: 18px;
}

.mode-option span {
  font-size: 14px;
  font-weight: 500;
  color: var(--slate-600);
}

.mode-option.active {
  border-color: #3b82f6;
  background: #eff6ff;
}

.mode-option.active span {
  color: #3b82f6;
}

.mode-option.active .el-icon {
  color: #3b82f6;
}

.mobile-mode-hint {
  font-size: 12px;
  color: var(--slate-500);
  padding: 8px 12px;
  background: var(--slate-50);
  border-radius: 8px;
}

/* 移动端计算公式 */
.mobile-calc-formula {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
  border-radius: 12px;
  margin-top: 16px;
}

.mobile-calc-formula .el-icon {
  font-size: 20px;
  color: #059669;
  flex-shrink: 0;
  margin-top: 2px;
}

.formula-content {
  flex: 1;
}

.formula-line {
  font-size: 14px;
  color: var(--slate-600);
  margin-bottom: 4px;
}

.formula-result {
  font-size: 15px;
  color: var(--slate-700);
}

.formula-result strong {
  color: #059669;
  font-size: 18px;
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

/* ==================== 移动端历史记录抽屉样式 ==================== */
.mobile-history-drawer :deep(.el-drawer__header) {
  margin-bottom: 0;
  padding: 16px 20px;
  border-bottom: 1px solid var(--slate-200);
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.mobile-history-drawer :deep(.el-drawer__header span) {
  font-size: 18px;
  font-weight: 600;
  color: var(--slate-800);
}

.mobile-history-drawer :deep(.el-drawer__body) {
  padding: 0;
  background: var(--slate-50);
}

/* 历史记录头部 */
.mobile-history-header {
  background: white;
  padding: 20px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--slate-200);
}

.mobile-history-material {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.mobile-material-icon {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.mobile-material-icon .el-icon {
  font-size: 28px;
  color: #2563eb;
}

.mobile-material-info {
  flex: 1;
}

.mobile-material-name {
  font-size: 18px;
  font-weight: 600;
  color: var(--slate-800);
  margin-bottom: 4px;
}

.mobile-material-code {
  font-size: 13px;
  color: var(--slate-500);
  font-family: 'Monaco', 'Menlo', monospace;
}

.mobile-current-price {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border-radius: 12px;
}

.mobile-current-price .price-label {
  font-size: 14px;
  color: var(--slate-600);
}

.mobile-current-price .price-value {
  font-size: 20px;
  font-weight: 700;
  color: #0284c7;
}

/* 历史记录列表 */
.mobile-history-list {
  padding: 12px;
  min-height: 200px;
}

.mobile-history-card {
  background: white;
  border-radius: 16px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.mobile-history-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--slate-100);
}

.history-time {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--slate-600);
}

.history-time .el-icon {
  font-size: 14px;
  color: var(--slate-400);
}

.operator-tag {
  font-size: 12px;
}

/* 历史记录卡片主体 */
.mobile-history-card-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.history-item.highlight {
  padding: 12px;
  background: var(--slate-50);
  border-radius: 10px;
}

.item-label {
  font-size: 13px;
  color: var(--slate-500);
}

.item-change {
  display: flex;
  align-items: center;
  gap: 8px;
}

.old-value {
  font-size: 13px;
  color: var(--slate-400);
  text-decoration: line-through;
}

.new-value {
  font-size: 14px;
  font-weight: 600;
  color: var(--slate-700);
}

.new-value.price-up {
  color: #ef4444;
}

.new-value.price-down {
  color: #10b981;
}

.arrow-icon {
  font-size: 12px;
  color: var(--slate-400);
}

/* 价格变化指示器 */
.price-change-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 12px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 600;
  margin-top: 4px;
}

.price-change-indicator.up {
  background: #fef2f2;
  color: #ef4444;
}

.price-change-indicator.down {
  background: #ecfdf5;
  color: #10b981;
}

/* 移动端分页 */
.mobile-history-pagination {
  padding: 16px;
  display: flex;
  justify-content: center;
  background: white;
  border-top: 1px solid var(--slate-200);
}

/* 移动端批量操作栏 */
.mobile-batch-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: white;
  padding: 12px 16px;
  margin-bottom: 12px;
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--slate-200);
}

.mobile-batch-info {
  font-size: 14px;
  color: var(--slate-700);
}

/* 移动端卡片复选框 */
.mobile-card-checkbox {
  padding: 12px 8px 12px 12px;
  display: flex;
  align-items: center;
}

.mobile-material-card {
  display: flex;
  align-items: stretch;
}

.mobile-material-card.selected {
  border-color: #3b82f6;
  background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
}

.mobile-card-content {
  flex: 1;
  padding: 12px 12px 12px 0;
}

/* 分类管理对话框 */
.category-manager-dialog :deep(.el-dialog__header) {
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.category-manager-content {
  padding: 10px 0;
}

.category-manager-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  border-radius: var(--radius);
  margin-bottom: 20px;
  color: #1e40af;
  font-size: 13px;
}

.category-manager-tip .el-icon {
  font-size: 16px;
}

.category-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
  max-height: 400px;
  overflow-y: auto;
}

.category-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--slate-50);
  border-radius: var(--radius);
  border: 1px solid var(--slate-200);
}

.category-inputs {
  flex: 1;
  display: flex;
  gap: 12px;
}

.add-category-btn {
  width: 100%;
}

/* 批量修改分类对话框 */
.batch-category-dialog :deep(.el-dialog__header) {
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.batch-category-content {
  padding: 10px 0;
}

.batch-info {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  border-radius: var(--radius);
  margin-bottom: 20px;
  color: #1e40af;
}

.batch-info .el-icon {
  font-size: 18px;
}

.batch-info strong {
  font-size: 18px;
  margin: 0 4px;
}

.selected-materials-preview {
  margin-top: 20px;
  padding: 16px;
  background: var(--slate-50);
  border-radius: var(--radius);
}

.preview-title {
  font-size: 13px;
  color: var(--slate-600);
  margin-bottom: 12px;
  font-weight: 500;
}

.preview-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.preview-tag {
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 移动端隐藏桌面端元素 */
@media (max-width: 768px) {
  .desktop-only {
    display: none !important;
  }
}

/* 桌面端隐藏移动端元素 */
@media (min-width: 769px) {
  .mobile-edit-drawer,
  .mobile-history-drawer {
    display: none !important;
  }
}
</style>
