<template>
  <div class="douyin-view">
    <!-- 操作按钮 -->
    <div class="page-actions">
      <el-button type="primary" :icon="Upload" @click="showImportDialog = true" size="large">
        导入抖音套餐
      </el-button>
      <el-button :icon="TrendCharts" @click="showStatistics = true" size="large">
        统计分析
      </el-button>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="16" class="stats-row">
      <el-col :xs="12" :sm="12" :md="6" :lg="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
            <el-icon><Box /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ statistics.total }}</div>
            <div class="stat-label">总套餐数</div>
          </div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="12" :md="6" :lg="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%);">
            <el-icon><CircleCheck /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ statistics.online }}</div>
            <div class="stat-label">在线套餐</div>
          </div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="12" :md="6" :lg="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);">
            <el-icon><Money /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">¥{{ averageProfit.toFixed(2) }}</div>
            <div class="stat-label">平均毛利</div>
          </div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="12" :md="6" :lg="6">
        <div class="stat-card">
          <div class="stat-icon" style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);">
            <el-icon><TrendCharts /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ averageProfitRate.toFixed(1) }}%</div>
            <div class="stat-label">平均毛利率</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 筛选栏 -->
    <el-card class="filter-card" shadow="hover">
      <el-row :gutter="16" align="middle">
        <el-col :xs="24" :sm="12" :md="6">
          <el-input
            v-model="filter.keyword"
            placeholder="搜索商品名称/ID"
            clearable
            :prefix-icon="Search"
            class="filter-input"
          />
        </el-col>
        <el-col :xs="12" :sm="6" :md="4">
          <el-select v-model="filter.status" placeholder="商品状态" clearable class="filter-select">
            <el-option
              v-for="item in DOUYIN_STATUS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-col>
        <el-col :xs="12" :sm="6" :md="4">
          <el-select v-model="filter.channel" placeholder="投放渠道" clearable class="filter-select">
            <el-option
              v-for="item in DOUYIN_CHANNELS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-col>
        <el-col :xs="24" :sm="12" :md="6">
          <div class="price-range">
            <div class="input-with-prefix">
              <span class="input-prefix">¥</span>
              <el-input-number
                v-model="filter.minPrice"
                placeholder="最低价"
                :min="0"
                :precision="2"
                class="price-input"
              />
            </div>
            <span class="range-separator">-</span>
            <div class="input-with-prefix">
              <span class="input-prefix">¥</span>
              <el-input-number
                v-model="filter.maxPrice"
                placeholder="最高价"
                :min="0"
                :precision="2"
                class="price-input"
              />
            </div>
          </div>
        </el-col>
        <el-col :xs="24" :sm="12" :md="4">
          <div class="filter-actions">
            <el-button type="primary" :icon="Search" @click="applyFilter">筛选</el-button>
            <el-button :icon="Refresh" @click="resetFilter">重置</el-button>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- 套餐列表 - 桌面端 -->
    <el-card class="packages-card desktop-only" shadow="hover">
      <el-table :data="paginatedPackages" class="packages-table" v-loading="loading">
        <el-table-column type="expand" width="50">
          <template #default="{ row }">
            <div class="package-detail">
              <el-row :gutter="24">
                <el-col :span="12">
                  <div class="detail-section">
                    <div class="section-title">
                      <el-icon><Document /></el-icon>
                      商品信息
                    </div>
                    <div class="detail-grid">
                      <div class="detail-item">
                        <span class="detail-label">商品ID</span>
                        <span class="detail-value">{{ row.id }}</span>
                      </div>
                      <div class="detail-item">
                        <span class="detail-label">平台券ID</span>
                        <span class="detail-value">{{ row.platformCouponId }}</span>
                      </div>
                      <div class="detail-item">
                        <span class="detail-label">归属户</span>
                        <span class="detail-value">{{ row.merchantName }}</span>
                      </div>
                      <div class="detail-item">
                        <span class="detail-label">适用门店</span>
                        <span class="detail-value">{{ row.storeCount }} 家</span>
                      </div>
                      <div class="detail-item">
                        <span class="detail-label">券码类型</span>
                        <span class="detail-value">{{ row.couponType }}</span>
                      </div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="12">
                  <div class="detail-section">
                    <div class="section-title">
                      <el-icon><Clock /></el-icon>
                      时间信息
                    </div>
                    <div class="detail-grid">
                      <div class="detail-item full">
                        <span class="detail-label">售卖时间</span>
                        <span class="detail-value">{{ row.saleStartTime }} ~ {{ row.saleEndTime }}</span>
                      </div>
                      <div class="detail-item">
                        <span class="detail-label">可用日期</span>
                        <span class="detail-value">{{ row.availableDays }}</span>
                      </div>
                      <div class="detail-item">
                        <span class="detail-label">不可用日期</span>
                        <span class="detail-value">{{ row.unavailableDays || '无' }}</span>
                      </div>
                      <div class="detail-item full">
                        <span class="detail-label">可用时段</span>
                        <span class="detail-value">{{ row.availableHours }}</span>
                      </div>
                    </div>
                  </div>
                </el-col>
              </el-row>
              
              <!-- 关联产品 -->
              <div class="linked-products-section">
                <div class="section-header">
                  <div class="section-title">
                    <el-icon><Link /></el-icon>
                    关联产品
                  </div>
                  <el-button type="primary" link :icon="Plus" @click="openLinkDialog(row)">
                    添加产品
                  </el-button>
                </div>
                <el-table :data="row.linkedProducts" class="linked-table" size="small" v-if="row.linkedProducts.length > 0">
                  <el-table-column prop="productName" label="产品名称" min-width="200" show-overflow-tooltip />
                  <el-table-column prop="quantity" label="数量" width="80" align="center" />
                  <el-table-column label="单位成本" width="120" align="right">
                    <template #default="{ row }">
                      <span class="price-text">¥{{ (row.unitCost || 0).toFixed(2) }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="小计" width="120" align="right">
                    <template #default="{ row }">
                      <span class="price-text highlight">¥{{ ((row.unitCost || 0) * (row.quantity || 0)).toFixed(2) }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="100" align="center">
                    <template #default="{ row: productRow }">
                      <el-button type="danger" link :icon="Delete" @click="unlinkProduct(row.id, productRow.productId)">
                        移除
                      </el-button>
                    </template>
                  </el-table-column>
                </el-table>
                <el-empty v-else description="暂无关联产品，请点击上方按钮添加" :image-size="80" class="linked-empty">
                  <template #image>
                    <el-icon class="empty-icon"><Link /></el-icon>
                  </template>
                </el-empty>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="name" label="商品名称" min-width="260" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="package-name-cell">
              <div class="package-name">{{ row.name }}</div>
              <div class="package-id">ID: {{ row.id }}</div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="价格信息" width="180">
          <template #default="{ row }">
            <div class="price-info">
              <div class="sale-price">
                <span class="price-label">售价</span>
                <span class="price-value">¥{{ (row.salePrice || 0).toFixed(2) }}</span>
              </div>
              <div class="original-price" v-if="row.originalPrice > 0">
                <span class="price-label">原价</span>
                <span class="price-value line-through">¥{{ (row.originalPrice || 0).toFixed(2) }}</span>
              </div>
              <div class="promo-price" v-if="row.promotionalPrice > 0">
                <span class="price-label">促销</span>
                <span class="price-value promo">¥{{ (row.promotionalPrice || 0).toFixed(2) }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="channel" label="投放渠道" width="130">
          <template #default="{ row }">
            <el-tag size="small" :type="getChannelType(row.channel)" effect="light" class="channel-tag">
              {{ row.channel }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag size="small" :type="getStatusType(row.status)" effect="light" class="status-tag">
              <el-icon v-if="row.status === '在线'"><CircleCheck /></el-icon>
              <el-icon v-else-if="row.status === '下线'"><CircleClose /></el-icon>
              <el-icon v-else><Warning /></el-icon>
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="成本/毛利" width="160">
          <template #default="{ row }">
            <div class="profit-info">
              <div class="cost-row">
                <span class="label">成本</span>
                <span class="value">¥{{ (calculateCost(row) || 0).toFixed(2) }}</span>
              </div>
              <div class="profit-row">
                <span class="label">毛利</span>
                <span class="value" :class="getProfitClass(calculateProfit(row).profit)">
                  ¥{{ (calculateProfit(row).profit || 0).toFixed(2) }}
                </span>
              </div>
              <div class="rate-row">
                <span class="label">毛利率</span>
                <span class="value" :class="getProfitRateClass(calculateProfit(row).profitRate)">
                  {{ (calculateProfit(row).profitRate || 0).toFixed(1) }}%
                </span>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <div class="action-btns">
              <el-button type="primary" link :icon="Edit" @click="editPackage(row)">
                编辑
              </el-button>
              <el-button type="danger" link :icon="Delete" @click="deletePackage(row.id)">
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      
      <el-empty v-if="filteredPackages.length === 0" description="暂无抖音套餐数据" class="custom-empty">
        <template #image>
          <el-icon class="empty-icon"><Box /></el-icon>
        </template>
        <el-button type="primary" :icon="Upload" @click="showImportDialog = true">
          导入抖音套餐
        </el-button>
      </el-empty>

      <!-- 桌面端分页 -->
      <div class="pagination-wrapper" v-if="filteredPackages.length > 0">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="filteredPackages.length"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 移动端卡片列表 -->
    <div class="mobile-card-list mobile-only">
      <div
        v-for="row in paginatedPackages"
        :key="row.id"
        class="mobile-package-card"
      >
        <div class="mobile-card-header">
          <div class="mobile-card-title">
            <span class="mobile-package-name">{{ row.name }}</span>
            <el-tag size="small" :type="getStatusType(row.status)" effect="light" class="mobile-status-tag">
              {{ row.status }}
            </el-tag>
          </div>
          <div class="mobile-card-code">ID: {{ row.id }}</div>
        </div>

        <div class="mobile-card-body">
          <div class="mobile-info-row">
            <div class="mobile-info-item">
              <span class="mobile-info-label">售价</span>
              <span class="mobile-info-value price-highlight">¥{{ (row.salePrice || 0).toFixed(2) }}</span>
            </div>
            <div class="mobile-info-item">
              <span class="mobile-info-label">渠道</span>
              <el-tag size="small" :type="getChannelType(row.channel)" effect="light">
                {{ row.channel }}
              </el-tag>
            </div>
          </div>

          <div class="mobile-info-row">
            <div class="mobile-info-item">
              <span class="mobile-info-label">成本</span>
              <span class="mobile-info-value">¥{{ (calculateCost(row) || 0).toFixed(2) }}</span>
            </div>
            <div class="mobile-info-item">
              <span class="mobile-info-label">毛利</span>
              <span class="mobile-info-value" :class="getProfitClass(calculateProfit(row).profit)">
                ¥{{ (calculateProfit(row).profit || 0).toFixed(2) }}
              </span>
            </div>
          </div>

          <div class="mobile-info-row">
            <div class="mobile-info-item">
              <span class="mobile-info-label">毛利率</span>
              <span class="mobile-info-value" :class="getProfitRateClass(calculateProfit(row).profitRate)">
                {{ (calculateProfit(row).profitRate || 0).toFixed(1) }}%
              </span>
            </div>
            <div class="mobile-info-item">
              <span class="mobile-info-label">关联产品</span>
              <span class="mobile-info-value">{{ row.linkedProducts?.length || 0 }} 个</span>
            </div>
          </div>
        </div>

        <div class="mobile-card-footer">
          <el-button type="primary" size="small" @click="editPackage(row)">
            <el-icon><Edit /></el-icon>
            编辑
          </el-button>
          <el-button type="info" size="small" @click="openLinkDialog(row)">
            <el-icon><Link /></el-icon>
            关联
          </el-button>
          <el-button type="danger" size="small" @click="deletePackage(row.id)">
            <el-icon><Delete /></el-icon>
            删除
          </el-button>
        </div>
      </div>

      <!-- 移动端空状态 -->
      <el-empty v-if="filteredPackages.length === 0" description="暂无抖音套餐数据" class="custom-empty mobile-empty">
        <template #image>
          <el-icon class="empty-icon"><Box /></el-icon>
        </template>
        <el-button type="primary" :icon="Upload" @click="showImportDialog = true">
          导入抖音套餐
        </el-button>
      </el-empty>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="filteredPackages.length"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <!-- 导入对话框 -->
    <el-dialog v-model="showImportDialog" title="导入抖音套餐" width="800px" class="import-dialog">
      <el-upload
        drag
        action="#"
        :auto-upload="false"
        :on-change="handleFileChange"
        accept=".xlsx,.xls"
        :limit="1"
        class="upload-area"
      >
        <el-icon class="upload-icon"><UploadFilled /></el-icon>
        <div class="upload-text">
          拖拽文件到此处或 <em>点击上传</em>
        </div>
        <template #tip>
          <div class="upload-tip">
            <el-icon><InfoFilled /></el-icon>
            请上传抖音后台导出的商品明细Excel文件
          </div>
        </template>
      </el-upload>
      
      <!-- 预览区域 -->
      <div v-if="previewData.packages.length > 0" class="import-preview">
        <div class="preview-header">
          <el-icon><View /></el-icon>
          <span>导入预览</span>
        </div>
        <el-row :gutter="16" class="preview-stats">
          <el-col :span="8">
            <div class="preview-stat">
              <div class="stat-icon blue">
                <el-icon><Document /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ previewData.total }}</div>
                <div class="stat-label">总记录数</div>
              </div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="preview-stat">
              <div class="stat-icon green">
                <el-icon><CircleCheck /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value" style="color: #10b981;">{{ previewData.valid }}</div>
                <div class="stat-label">有效记录</div>
              </div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="preview-stat">
              <div class="stat-icon red">
                <el-icon><CircleClose /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value" style="color: #ef4444;">{{ previewData.invalid }}</div>
                <div class="stat-label">无效记录</div>
              </div>
            </div>
          </el-col>
        </el-row>
        
        <el-alert
          v-if="previewData.errors.length > 0"
          :title="`发现 ${previewData.errors.length} 个警告`"
          type="warning"
          :closable="false"
          show-icon
          class="preview-alert"
        >
          <div v-for="(error, index) in previewData.errors.slice(0, 5)" :key="index" class="error-item">
            {{ error }}
          </div>
          <div v-if="previewData.errors.length > 5" class="more-errors">
            ...还有 {{ previewData.errors.length - 5 }} 个警告
          </div>
        </el-alert>
        
        <el-table :data="previewData.packages.slice(0, 5)" class="preview-table" size="small">
          <el-table-column prop="name" label="商品名称" show-overflow-tooltip min-width="200" />
          <el-table-column prop="salePrice" label="售价" width="100" align="right">
            <template #default="{ row }">
              <span class="price-tag">¥{{ row.salePrice?.toFixed(2) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="channel" label="渠道" width="120" />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="{ row }">
              <el-tag size="small" :type="getStatusType(row.status)" effect="light">
                {{ row.status }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
      </div>
      
      <template #footer>
        <el-button @click="showImportDialog = false">取消</el-button>
        <el-button 
          type="primary" 
          :disabled="previewData.valid === 0"
          @click="confirmImport"
          :icon="Select"
        >
          确认导入 ({{ previewData.valid }}条)
        </el-button>
      </template>
    </el-dialog>

    <!-- 桌面端关联产品对话框 -->
    <el-dialog v-model="showLinkDialog" :title="isEditMode ? '添加关联产品' : '关联本地产品'" width="600px" class="link-dialog desktop-only">
      <el-form :model="linkForm" label-width="100px" class="link-form">
        <el-form-item label="选择产品">
          <el-select
            v-model="linkForm.productId"
            placeholder="请选择产品"
            filterable
            class="product-select"
            @change="onProductSelect"
          >
            <el-option
              v-for="product in productStore.products"
              :key="product.id"
              :label="product.name"
              :value="product.id"
            >
              <div class="product-option">
                <span class="product-name">{{ product.name }}</span>
                <span class="product-cost">¥{{ (product.unitCost || 0).toFixed(2) }}</span>
              </div>
            </el-option>
          </el-select>
        </el-form-item>

        <el-form-item label="数量">
          <el-input-number v-model="linkForm.quantity" :min="1" :max="100" class="quantity-input" />
        </el-form-item>

        <el-form-item label="单位成本">
          <div class="input-with-prefix disabled">
            <span class="input-prefix">¥</span>
            <el-input-number
              v-model="linkForm.unitCost"
              :min="0"
              :precision="2"
              disabled
              class="cost-input"
            />
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showLinkDialog = false">取消</el-button>
        <el-button type="primary" @click="handleConfirmLink" :icon="Check">
          {{ isEditMode ? '添加' : '确认关联' }}
        </el-button>
        <el-button type="success" @click="handleConfirmAndContinue" :icon="Plus" v-if="isEditMode">
          添加并继续
        </el-button>
      </template>
    </el-dialog>

    <!-- 移动端关联产品抽屉 -->
    <el-drawer
      v-model="mobileLinkDrawerVisible"
      :title="isEditMode ? '添加关联产品' : '关联本地产品'"
      size="100%"
      :with-header="true"
      class="mobile-link-drawer"
      destroy-on-close
    >
      <div class="mobile-link-content">
        <div class="mobile-form-card">
          <div class="mobile-form-item">
            <label class="mobile-form-label">选择产品 <span class="required">*</span></label>
            <el-select
              v-model="linkForm.productId"
              placeholder="请选择产品"
              filterable
              size="large"
              style="width: 100%;"
              @change="onProductSelect"
            >
              <el-option
                v-for="product in productStore.products"
                :key="product.id"
                :label="product.name"
                :value="product.id"
              >
                <div class="mobile-product-option">
                  <span class="mobile-product-name">{{ product.name }}</span>
                  <span class="mobile-product-cost">¥{{ (product.unitCost || 0).toFixed(2) }}</span>
                </div>
              </el-option>
            </el-select>
          </div>

          <div class="mobile-form-item">
            <label class="mobile-form-label">数量</label>
            <el-input-number v-model="linkForm.quantity" :min="1" :max="100" size="large" style="width: 100%;" />
          </div>

          <div class="mobile-form-item">
            <label class="mobile-form-label">单位成本</label>
            <div class="mobile-cost-display">
              <span class="cost-prefix">¥</span>
              <span class="cost-value">{{ (linkForm.unitCost || 0).toFixed(2) }}</span>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="mobile-drawer-footer">
          <el-button size="large" @click="mobileLinkDrawerVisible = false" class="footer-btn">取消</el-button>
          <el-button type="primary" size="large" @click="handleMobileConfirmLink" class="footer-btn">
            <el-icon><Check /></el-icon>
            {{ isEditMode ? '添加' : '确认关联' }}
          </el-button>
          <el-button type="success" size="large" @click="handleMobileConfirmAndContinue" class="footer-btn" v-if="isEditMode">
            <el-icon><Plus /></el-icon>
            添加并继续
          </el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 桌面端编辑套餐对话框 -->
    <el-dialog v-model="showEditDialog" title="编辑抖音套餐" width="800px" class="edit-dialog desktop-only">
      <el-form :model="editForm" label-width="120px" class="edit-form">
        <!-- 基本信息 -->
        <div class="form-section">
          <div class="section-title">
            <el-icon><InfoFilled /></el-icon>
            基本信息
          </div>
          <el-form-item label="商品名称">
            <el-input v-model="editForm.name" placeholder="请输入商品名称" />
          </el-form-item>
          
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="投放渠道">
                <el-select v-model="editForm.channel" placeholder="请选择投放渠道" class="full-width">
                  <el-option
                    v-for="item in DOUYIN_CHANNELS"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="商品状态">
                <el-select v-model="editForm.status" placeholder="请选择商品状态" class="full-width">
                  <el-option
                    v-for="item in DOUYIN_STATUS"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
        </div>
        
        <div class="form-section">
          <div class="section-title">
            <el-icon><Money /></el-icon>
            价格设置
          </div>
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="售价">
                <div class="input-with-prefix">
                  <span class="input-prefix">¥</span>
                  <el-input-number
                    v-model="editForm.salePrice"
                    :min="0"
                    :precision="2"
                    :step="0.1"
                    class="price-input"
                    placeholder="请输入售价"
                  />
                </div>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="原价">
                <div class="input-with-prefix">
                  <span class="input-prefix">¥</span>
                  <el-input-number
                    v-model="editForm.originalPrice"
                    :min="0"
                    :precision="2"
                    :step="0.1"
                    class="price-input"
                    placeholder="请输入原价"
                  />
                </div>
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="促销价">
                <div class="input-with-prefix">
                  <span class="input-prefix">¥</span>
                  <el-input-number
                    v-model="editForm.promotionalPrice"
                    :min="0"
                    :precision="2"
                    :step="0.1"
                    class="price-input"
                    placeholder="请输入促销价"
                  />
                </div>
              </el-form-item>
            </el-col>
          </el-row>
        </div>
        
        <div class="form-section">
          <div class="section-title">
            <el-icon><Link /></el-icon>
            关联产品
          </div>
          <el-alert
            title="提示"
            type="info"
            :closable="false"
            show-icon
            class="info-alert"
          >
            请添加或编辑与此抖音套餐关联的本地产品，用于成本计算。
          </el-alert>
          
          <el-button type="primary" :icon="Plus" @click="openLinkProductFromEdit" class="add-product-btn">
            添加产品
          </el-button>
          
          <el-table :data="editForm.linkedProducts" class="linked-products-table" size="small" v-if="editForm.linkedProducts && editForm.linkedProducts.length > 0">
            <el-table-column prop="productName" label="产品名称" min-width="200" show-overflow-tooltip />
            <el-table-column prop="quantity" label="数量" width="80" align="center" />
            <el-table-column label="单位成本" width="120" align="right">
              <template #default="{ row }">
                <span class="price-text">¥{{ (row.unitCost || 0).toFixed(2) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="小计" width="120" align="right">
              <template #default="{ row }">
                <span class="price-text highlight">¥{{ ((row.unitCost || 0) * (row.quantity || 0)).toFixed(2) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="80" fixed="right" align="center">
              <template #default="{ $index }">
                <el-button
                  type="danger"
                  link
                  size="small"
                  :icon="Delete"
                  @click="removeLinkedProduct($index)"
                >
                  移除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          
          <el-empty v-else description="暂无关联产品" :image-size="80" class="linked-empty">
            <template #image>
              <el-icon class="empty-icon"><Link /></el-icon>
            </template>
          </el-empty>
        </div>
      </el-form>
      
      <template #footer>
        <el-button @click="showEditDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmEdit" :icon="Select">保存修改</el-button>
      </template>
    </el-dialog>

    <!-- 移动端编辑套餐抽屉 -->
    <el-drawer
      v-model="mobileEditDrawerVisible"
      title="编辑抖音套餐"
      size="100%"
      :with-header="true"
      class="mobile-edit-drawer"
      destroy-on-close
    >
      <div class="mobile-edit-content">
        <!-- 基本信息卡片 -->
        <div class="mobile-form-card">
          <div class="mobile-card-section-title">
            <el-icon><InfoFilled /></el-icon>
            基本信息
          </div>
          <div class="mobile-form-item">
            <label class="mobile-form-label">商品名称</label>
            <el-input v-model="editForm.name" placeholder="请输入商品名称" size="large" />
          </div>
          <div class="mobile-form-row">
            <div class="mobile-form-item half">
              <label class="mobile-form-label">投放渠道</label>
              <el-select v-model="editForm.channel" placeholder="请选择投放渠道" size="large" style="width: 100%;">
                <el-option
                  v-for="item in DOUYIN_CHANNELS"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </div>
            <div class="mobile-form-item half">
              <label class="mobile-form-label">商品状态</label>
              <el-select v-model="editForm.status" placeholder="请选择商品状态" size="large" style="width: 100%;">
                <el-option
                  v-for="item in DOUYIN_STATUS"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </div>
          </div>
        </div>

        <!-- 价格设置卡片 -->
        <div class="mobile-form-card">
          <div class="mobile-card-section-title">
            <el-icon><Money /></el-icon>
            价格设置
          </div>
          <div class="mobile-form-row">
            <div class="mobile-form-item third">
              <label class="mobile-form-label">售价</label>
              <el-input-number
                v-model="editForm.salePrice"
                :min="0"
                :precision="2"
                :step="0.1"
                placeholder="售价"
                size="large"
                style="width: 100%;"
              >
                <template #prefix>¥</template>
              </el-input-number>
            </div>
            <div class="mobile-form-item third">
              <label class="mobile-form-label">原价</label>
              <el-input-number
                v-model="editForm.originalPrice"
                :min="0"
                :precision="2"
                :step="0.1"
                placeholder="原价"
                size="large"
                style="width: 100%;"
              >
                <template #prefix>¥</template>
              </el-input-number>
            </div>
            <div class="mobile-form-item third">
              <label class="mobile-form-label">促销价</label>
              <el-input-number
                v-model="editForm.promotionalPrice"
                :min="0"
                :precision="2"
                :step="0.1"
                placeholder="促销价"
                size="large"
                style="width: 100%;"
              >
                <template #prefix>¥</template>
              </el-input-number>
            </div>
          </div>
        </div>

        <!-- 关联产品卡片 -->
        <div class="mobile-form-card">
          <div class="mobile-card-section-title">
            <el-icon><Link /></el-icon>
            关联产品
            <span class="product-count">{{ editForm.linkedProducts?.length || 0 }} 个</span>
          </div>
          
          <el-alert
            title="提示"
            type="info"
            :closable="false"
            show-icon
            class="mobile-info-alert"
          >
            添加关联的本地产品，用于成本计算
          </el-alert>
          
          <el-button type="primary" :icon="Plus" @click="openLinkProductFromEdit" class="mobile-add-product-btn">
            添加产品
          </el-button>
          
          <!-- 关联产品列表 -->
          <div class="mobile-linked-list" v-if="editForm.linkedProducts && editForm.linkedProducts.length > 0">
            <div
              v-for="(item, index) in editForm.linkedProducts"
              :key="index"
              class="mobile-linked-item"
            >
              <div class="mobile-linked-header">
                <span class="mobile-linked-name">{{ item.productName }}</span>
                <el-button type="danger" link size="small" @click="removeLinkedProduct(index)">
                  <el-icon><Delete /></el-icon>
                </el-button>
              </div>
              <div class="mobile-linked-info">
                <div class="mobile-linked-row">
                  <span class="mobile-linked-label">数量</span>
                  <span class="mobile-linked-value">{{ item.quantity }}</span>
                </div>
                <div class="mobile-linked-row">
                  <span class="mobile-linked-label">单位成本</span>
                  <span class="mobile-linked-value">¥{{ (item.unitCost || 0).toFixed(2) }}</span>
                </div>
                <div class="mobile-linked-row">
                  <span class="mobile-linked-label">小计</span>
                  <span class="mobile-linked-value highlight">¥{{ ((item.unitCost || 0) * (item.quantity || 0)).toFixed(2) }}</span>
                </div>
              </div>
            </div>
          </div>
          
          <el-empty v-else description="暂无关联产品" :image-size="80" class="mobile-linked-empty">
            <template #image>
              <el-icon class="mobile-empty-icon"><Link /></el-icon>
            </template>
          </el-empty>
        </div>
      </div>

      <template #footer>
        <div class="mobile-drawer-footer">
          <el-button size="large" @click="mobileEditDrawerVisible = false" class="footer-btn">取消</el-button>
          <el-button type="primary" size="large" @click="handleMobileEdit" class="footer-btn">
            <el-icon><Select /></el-icon>
            保存修改
          </el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 统计对话框 -->
    <el-dialog v-model="showStatistics" title="抖音套餐统计" width="700px" class="statistics-dialog">
      <div class="statistics-content">
        <div class="stats-grid">
          <div class="stat-item-card">
            <div class="stat-icon blue">
              <el-icon><Box /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ statistics.total }}</div>
              <div class="stat-label">总套餐数</div>
            </div>
          </div>
          <div class="stat-item-card">
            <div class="stat-icon green">
              <el-icon><CircleCheck /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ statistics.online }}</div>
              <div class="stat-label">在线套餐</div>
            </div>
          </div>
          <div class="stat-item-card">
            <div class="stat-icon gray">
              <el-icon><CircleClose /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ statistics.offline }}</div>
              <div class="stat-label">下线套餐</div>
            </div>
          </div>
        </div>
        
        <div class="channel-stats">
          <div class="section-title">
            <el-icon><PieChart /></el-icon>
            按投放渠道分布
          </div>
          <div class="channel-grid">
            <div class="channel-item">
              <div class="channel-icon live">
                <el-icon><VideoCamera /></el-icon>
              </div>
              <div class="channel-info">
                <div class="channel-value">{{ statistics.byChannel.live }}</div>
                <div class="channel-label">直播间展示</div>
              </div>
            </div>
            <div class="channel-item">
              <div class="channel-icon online">
                <el-icon><Shop /></el-icon>
              </div>
              <div class="channel-info">
                <div class="channel-value">{{ statistics.byChannel.online }}</div>
                <div class="channel-label">线上售卖</div>
              </div>
            </div>
            <div class="channel-item">
              <div class="channel-icon all">
                <el-icon><Grid /></el-icon>
              </div>
              <div class="channel-info">
                <div class="channel-value">{{ statistics.byChannel.all }}</div>
                <div class="channel-label">全渠道</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Upload,
  Search,
  Refresh,
  Plus,
  Delete,
  Edit,
  TrendCharts,
  UploadFilled,
  VideoCamera,
  Box,
  CircleCheck,
  CircleClose,
  Money,
  Document,
  Clock,
  Link,
  Warning,
  InfoFilled,
  View,
  Check,
  PieChart,
  Shop,
  Grid,
  Select,
} from '@element-plus/icons-vue'
import { useDouyinStore } from '@/stores/douyin'
import { useProductsStore } from '@/stores/products'
import { parseDouyinExcel, generateImportPreview } from '@/utils/douyinImporter'
import { importApi } from '@/api'
import type { DouyinPackage, DouyinPackageFilter } from '@/types/douyin'
import { DOUYIN_CHANNELS, DOUYIN_STATUS } from '@/types/douyin'

const douyinStore = useDouyinStore()
const productStore = useProductsStore()
const route = useRoute()

// 是否使用后端模式
const USE_BACKEND = import.meta.env.VITE_USE_BACKEND === 'true'

// 加载状态
const loading = ref(false)

// 筛选条件
const filter = reactive<DouyinPackageFilter>({
  keyword: '',
  status: '',
  channel: '',
  minPrice: undefined,
  maxPrice: undefined,
})

// 筛选后的套餐列表
const filteredPackages = computed(() => {
  return douyinStore.filterPackages(filter)
})

// 分页相关
const currentPage = ref(1)
const pageSize = ref(20)

// 分页后的套餐列表
const paginatedPackages = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredPackages.value.slice(start, end)
})

// 处理页码变化
const handlePageChange = (page: number) => {
  currentPage.value = page
}

// 处理每页条数变化
const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
}

// 统计数据
const statistics = computed(() => {
  return douyinStore.getStatistics()
})

// 计算平均毛利
const averageProfit = computed(() => {
  const packages = douyinStore.packages
  if (packages.length === 0) return 0
  const totalProfit = packages.reduce((sum, pkg) => {
    const profit = douyinStore.calculatePackageProfit(pkg.id)
    return sum + profit.profit
  }, 0)
  return totalProfit / packages.length
})

// 计算平均毛利率
const averageProfitRate = computed(() => {
  const packages = douyinStore.packages
  if (packages.length === 0) return 0
  const totalRate = packages.reduce((sum, pkg) => {
    const profit = douyinStore.calculatePackageProfit(pkg.id)
    return sum + profit.profitRate
  }, 0)
  return totalRate / packages.length
})

// 对话框显示状态
const showImportDialog = ref(false)
const showLinkDialog = ref(false)
const showStatistics = ref(false)
const showEditDialog = ref(false)

// 移动端抽屉显示控制
const mobileEditDrawerVisible = ref(false)
const mobileLinkDrawerVisible = ref(false)

// 是否为编辑模式
const isEditMode = ref(false)

// 检测是否为移动设备
const isMobile = () => {
  return window.innerWidth <= 768
}

// 编辑表单
const editForm = reactive<Partial<DouyinPackage>>({
  id: '',
  name: '',
  channel: '',
  status: '',
  salePrice: 0,
  originalPrice: 0,
  promotionalPrice: 0,
  saleStartTime: '',
  saleEndTime: '',
  availableDays: '',
  unavailableDays: '',
  availableHours: '',
  linkedProducts: [],
})

// 导入预览数据
const previewData = reactive({
  packages: [] as Partial<DouyinPackage>[],
  errors: [] as string[],
  total: 0,
  valid: 0,
  invalid: 0,
})

// 当前操作的套餐
const currentPackage = ref<DouyinPackage | null>(null)

// 关联产品表单
const linkForm = reactive({
  productId: '',
  productName: '',
  quantity: 1,
  unitCost: 0,
})

// 应用筛选
const applyFilter = () => {
  // 筛选逻辑已在 computed 中实现
}

// 重置筛选
const resetFilter = () => {
  filter.keyword = ''
  filter.status = ''
  filter.channel = ''
  filter.minPrice = undefined
  filter.maxPrice = undefined
}

// 处理文件上传
const handleFileChange = async (file: any) => {
  if (!file) return
  
  try {
    loading.value = true
    const result = await parseDouyinExcel(file.raw)
    
    previewData.packages = result.packages
    previewData.errors = result.errors
    
    const preview = generateImportPreview(result.packages)
    previewData.total = preview.total
    previewData.valid = preview.valid
    previewData.invalid = preview.invalid
    
    ElMessage.success(`解析完成，共 ${preview.total} 条记录`)
  } catch (error: any) {
    ElMessage.error(error.message || '解析失败')
  } finally {
    loading.value = false
  }
}

// 确认导入
const confirmImport = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要导入 ${previewData.valid} 条抖音套餐记录吗？`,
      '确认导入',
      { type: 'warning' }
    )
    
    const validPackages = previewData.packages.filter(
      pkg => !previewData.errors.some(e => e.includes(pkg.name || ''))
    )
    
    if (USE_BACKEND) {
      const res = await importApi.confirmDouyinImport({
        packages: validPackages as DouyinPackage[],
        fileName: 'douyin_import.xlsx'
      })

      if (res.code === 200) {
        ElMessage.success(`导入成功！共导入 ${res.data.imported} 条数据`)
        // 强制刷新抖音套餐列表（清除缓存）
        await douyinStore.refreshPackages()
      } else {
        ElMessage.error(res.message || '导入失败')
      }
    } else {
      douyinStore.addPackages(validPackages as any)
      ElMessage.success('导入成功')
    }
    
    showImportDialog.value = false
    
    previewData.packages = []
    previewData.errors = []
    previewData.total = 0
    previewData.valid = 0
    previewData.invalid = 0
  } catch (error) {
    console.error('导入失败:', error)
    ElMessage.error('导入失败')
  }
}

// 打开关联产品对话框
const openLinkDialog = (pkg: DouyinPackage) => {
  currentPackage.value = pkg
  linkForm.productId = ''
  linkForm.productName = ''
  linkForm.quantity = 1
  linkForm.unitCost = 0
  isEditMode.value = false
  // 根据设备类型显示不同的界面
  if (isMobile()) {
    mobileLinkDrawerVisible.value = true
  } else {
    showLinkDialog.value = true
  }
}

// 产品选择处理
const onProductSelect = (productId: string) => {
  const product = productStore.getProductById(productId)
  if (product) {
    linkForm.productName = product.name
    linkForm.unitCost = product.unitCost || 0
  }
}

// 确认关联产品
const confirmLink = () => {
  if (!currentPackage.value) return
  if (!linkForm.productId) {
    ElMessage.warning('请选择产品')
    return
  }
  
  douyinStore.linkProduct(
    currentPackage.value.id,
    linkForm.productId,
    linkForm.productName,
    linkForm.quantity,
    linkForm.unitCost
  )
  
  ElMessage.success('关联成功')
  showLinkDialog.value = false
}

// 移除关联产品
const unlinkProduct = (packageId: string, productId: string) => {
  douyinStore.unlinkProduct(packageId, productId)
  ElMessage.success('移除成功')
}

// 编辑套餐
const editPackage = (pkg: DouyinPackage) => {
  currentPackage.value = pkg
  editForm.id = pkg.id
  editForm.name = pkg.name
  editForm.channel = pkg.channel
  editForm.status = pkg.status
  editForm.salePrice = pkg.salePrice || 0
  editForm.originalPrice = pkg.originalPrice || 0
  editForm.promotionalPrice = pkg.promotionalPrice || 0
  editForm.saleStartTime = pkg.saleStartTime || ''
  editForm.saleEndTime = pkg.saleEndTime || ''
  editForm.availableDays = pkg.availableDays || ''
  editForm.unavailableDays = pkg.unavailableDays || ''
  editForm.availableHours = pkg.availableHours || ''
  editForm.linkedProducts = pkg.linkedProducts ? [...pkg.linkedProducts] : []

  // 根据设备类型显示不同的界面
  if (isMobile()) {
    mobileEditDrawerVisible.value = true
  } else {
    showEditDialog.value = true
  }
}

// 从编辑对话框打开关联产品对话框
const openLinkProductFromEdit = () => {
  linkForm.productId = ''
  linkForm.productName = ''
  linkForm.quantity = 1
  linkForm.unitCost = 0
  isEditMode.value = true
  // 根据设备类型显示不同的界面
  if (isMobile()) {
    mobileLinkDrawerVisible.value = true
  } else {
    showLinkDialog.value = true
  }
}

// 移除关联产品（编辑模式中）
const removeLinkedProduct = (index: number) => {
  editForm.linkedProducts?.splice(index, 1)
}

// 执行编辑提交（桌面端和移动端共用逻辑）
const executeEditSubmit = async () => {
  if (!editForm.id) {
    ElMessage.error('套餐 ID 不存在')
    return
  }

  try {
    loading.value = true

    if (USE_BACKEND) {
      const { douyinApi } = await import('@/api/backend')

      const packageData: Partial<DouyinPackage> = {
        id: editForm.id,
        name: editForm.name,
        status: editForm.status,
        channel: editForm.channel,
        salePrice: editForm.salePrice,
        originalPrice: editForm.originalPrice ?? 0,
        promotionalPrice: editForm.promotionalPrice ?? 0,
        linkedProducts: editForm.linkedProducts,
        // 添加必需的默认值
        platformCouponId: editForm.platformCouponId ?? '',
        stock: editForm.stock ?? 0,
        saleStartTime: editForm.saleStartTime ?? '',
        saleEndTime: editForm.saleEndTime ?? '',
        merchantId: editForm.merchantId ?? '',
        merchantName: editForm.merchantName ?? '',
        type: editForm.type ?? 'single',
        storeCount: editForm.storeCount ?? 1,
        couponType: editForm.couponType ?? '',
        availableDays: editForm.availableDays ?? '',
        unavailableDays: editForm.unavailableDays ?? '',
        availableHours: editForm.availableHours ?? '',
      }

      // 根据是否为编辑模式选择更新或创建
      if (isEditMode.value) {
        const result = await douyinApi.updatePackage(editForm.id, packageData)
        if (result.code === 200) {
          ElMessage.success('更新成功')
          showEditDialog.value = false
          mobileEditDrawerVisible.value = false
          await loadPackages()
        } else {
          ElMessage.error(result.message || '更新失败')
        }
      } else {
        // 新建模式
        const result = await douyinApi.createPackage(packageData as DouyinPackage)
        if (result.code === 200) {
          ElMessage.success('创建成功')
          showEditDialog.value = false
          mobileEditDrawerVisible.value = false
          await loadPackages()
        } else {
          ElMessage.error(result.message || '创建失败')
        }
      }
    } else {
      // 前端存储模式
      if (isEditMode.value) {
        douyinStore.updatePackage(editForm.id, editForm)
        ElMessage.success('更新成功')
      } else {
        // 新建模式
        douyinStore.addPackage({
          ...editForm,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        } as DouyinPackage)
        ElMessage.success('创建成功')
      }
      showEditDialog.value = false
      mobileEditDrawerVisible.value = false
    }
  } catch (error: any) {
    ElMessage.error(error.message || (isEditMode.value ? '更新失败' : '创建失败'))
  } finally {
    loading.value = false
  }
}

// 确认编辑（桌面端）
const confirmEdit = async () => {
  await executeEditSubmit()
}

// 移动端编辑提交
const handleMobileEdit = async () => {
  // 基础验证
  if (!editForm.name) {
    ElMessage.error('请输入商品名称')
    return
  }
  if (!editForm.channel) {
    ElMessage.error('请选择投放渠道')
    return
  }
  if (!editForm.status) {
    ElMessage.error('请选择商品状态')
    return
  }

  await executeEditSubmit()
}

// 处理确认关联产品按钮点击
const handleConfirmLink = () => {
  if (isEditMode.value) {
    confirmLinkFromEdit()
  } else {
    confirmLink()
  }
}

// 移动端处理确认关联产品
const handleMobileConfirmLink = () => {
  if (!linkForm.productId) {
    ElMessage.warning('请选择产品')
    return
  }

  if (isEditMode.value) {
    confirmLinkFromEdit()
  } else {
    confirmLink()
  }
  mobileLinkDrawerVisible.value = false
}

// 从编辑对话框中确认关联产品
const confirmLinkFromEdit = () => {
  if (!linkForm.productId) {
    ElMessage.warning('请选择产品')
    return
  }

  const product = productStore.getProductById(linkForm.productId)
  if (product) {
    linkForm.productName = product.name
    linkForm.unitCost = product.unitCost || 0
  }

  if (!editForm.linkedProducts) {
    editForm.linkedProducts = []
  }

  const existingIndex = editForm.linkedProducts.findIndex(p => p.productId === linkForm.productId)
  if (existingIndex >= 0) {
    editForm.linkedProducts[existingIndex] = {
      productId: linkForm.productId,
      productName: linkForm.productName,
      quantity: linkForm.quantity,
      unitCost: linkForm.unitCost,
    }
    ElMessage.success('产品已更新')
  } else {
    editForm.linkedProducts.push({
      productId: linkForm.productId,
      productName: linkForm.productName,
      quantity: linkForm.quantity,
      unitCost: linkForm.unitCost,
    })
    ElMessage.success('产品添加成功')
  }

  showLinkDialog.value = false
  mobileLinkDrawerVisible.value = false
}

// 处理添加并继续（桌面端）
const handleConfirmAndContinue = () => {
  if (!linkForm.productId) {
    ElMessage.warning('请选择产品')
    return
  }

  const product = productStore.getProductById(linkForm.productId)
  if (product) {
    linkForm.productName = product.name
    linkForm.unitCost = product.unitCost || 0
  }

  if (!editForm.linkedProducts) {
    editForm.linkedProducts = []
  }

  const existingIndex = editForm.linkedProducts.findIndex(p => p.productId === linkForm.productId)
  if (existingIndex >= 0) {
    editForm.linkedProducts[existingIndex] = {
      productId: linkForm.productId,
      productName: linkForm.productName,
      quantity: linkForm.quantity,
      unitCost: linkForm.unitCost,
    }
    ElMessage.success('产品已更新')
  } else {
    editForm.linkedProducts.push({
      productId: linkForm.productId,
      productName: linkForm.productName,
      quantity: linkForm.quantity,
      unitCost: linkForm.unitCost,
    })
    ElMessage.success('产品添加成功')
  }

  // 重置表单，继续添加
  linkForm.productId = ''
  linkForm.productName = ''
  linkForm.quantity = 1
  linkForm.unitCost = 0
}

// 处理添加并继续（移动端）
const handleMobileConfirmAndContinue = () => {
  if (!linkForm.productId) {
    ElMessage.warning('请选择产品')
    return
  }

  const product = productStore.getProductById(linkForm.productId)
  if (product) {
    linkForm.productName = product.name
    linkForm.unitCost = product.unitCost || 0
  }

  if (!editForm.linkedProducts) {
    editForm.linkedProducts = []
  }

  const existingIndex = editForm.linkedProducts.findIndex(p => p.productId === linkForm.productId)
  if (existingIndex >= 0) {
    editForm.linkedProducts[existingIndex] = {
      productId: linkForm.productId,
      productName: linkForm.productName,
      quantity: linkForm.quantity,
      unitCost: linkForm.unitCost,
    }
    ElMessage.success('产品已更新')
  } else {
    editForm.linkedProducts.push({
      productId: linkForm.productId,
      productName: linkForm.productName,
      quantity: linkForm.quantity,
      unitCost: linkForm.unitCost,
    })
    ElMessage.success('产品添加成功')
  }

  // 重置表单，继续添加
  linkForm.productId = ''
  linkForm.productName = ''
  linkForm.quantity = 1
  linkForm.unitCost = 0
}

// 删除套餐
const deletePackage = async (id: string) => {
  try {
    await ElMessageBox.confirm('确定要删除这个抖音套餐吗？', '提示', {
      type: 'warning',
    })
    douyinStore.deletePackage(id)
    ElMessage.success('删除成功')
  } catch {
    // 用户取消
  }
}

// 计算成本
const calculateCost = (pkg: DouyinPackage) => {
  return douyinStore.calculatePackageCost(pkg.id)
}

// 计算毛利
const calculateProfit = (pkg: DouyinPackage) => {
  return douyinStore.calculatePackageProfit(pkg.id)
}

// 获取渠道标签类型
const getChannelType = (channel: string) => {
  const map: Record<string, any> = {
    '仅直播间展示': 'danger',
    '仅线上售卖': 'primary',
    '全渠道': 'success',
  }
  return map[channel] || 'info'
}

// 获取状态标签类型
const getStatusType = (status: string) => {
  const map: Record<string, any> = {
    '在线': 'success',
    '下线': 'info',
    '审核中': 'warning',
  }
  return map[status] || 'info'
}

// 获取利润样式
const getProfitClass = (profit: number) => {
  if (profit > 0) return 'text-success'
  if (profit < 0) return 'text-danger'
  return 'text-warning'
}

// 获取利润率样式
const getProfitRateClass = (rate: number) => {
  if (rate >= 30) return 'text-success'
  if (rate >= 10) return 'text-primary'
  return 'text-danger'
}

// 加载套餐列表
const loadPackages = async () => {
  if (USE_BACKEND) {
    const { douyinApi } = await import('@/api/backend')
    const res = await douyinApi.getPackages({ page: 1, pageSize: 1000 })
    if (res.code === 200) {
      douyinStore.packages = res.data.list
    }
  }
}

// 从AI套餐页面接收数据并创建新套餐
const handleAIPackageData = () => {
  const aiPackageParam = route.query.aiPackage as string
  if (!aiPackageParam) return

  try {
    const aiPackageData = JSON.parse(aiPackageParam)

    // 填充编辑表单
    editForm.id = `DY_AI_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    editForm.name = aiPackageData.name || 'AI生成套餐'
    editForm.channel = 'online'
    editForm.status = 'online'
    editForm.salePrice = aiPackageData.salePrice || 0
    editForm.originalPrice = 0
    editForm.promotionalPrice = 0
    editForm.saleStartTime = ''
    editForm.saleEndTime = ''
    editForm.availableDays = ''
    editForm.unavailableDays = ''
    editForm.availableHours = ''
    editForm.linkedProducts = aiPackageData.linkedProducts || []

    // 设置为非编辑模式（新建模式）
    isEditMode.value = false

    // 打开编辑对话框
    if (isMobile()) {
      mobileEditDrawerVisible.value = true
    } else {
      showEditDialog.value = true
    }

    ElMessage.success('已从AI套餐页面导入数据，请完善信息后保存')
  } catch (error) {
    console.error('解析AI套餐数据失败:', error)
    ElMessage.error('解析AI套餐数据失败')
  }
}

// 初始化
onMounted(() => {
  // 检查是否有从AI套餐页面传来的数据
  handleAIPackageData()
})
</script>

<style scoped>
.douyin-view {
  padding: 24px;
}

/* 操作按钮 */
.page-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-bottom: 24px;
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

/* 筛选卡片 */
.filter-card {
  margin-bottom: 24px;
}

.filter-input,
.filter-select {
  width: 100%;
}

.price-range {
  display: flex;
  align-items: center;
  gap: 8px;
}

.input-with-prefix {
  display: flex;
  align-items: center;
  flex: 1;
}

.input-with-prefix .input-prefix {
  padding: 0 10px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-right: none;
  border-radius: 8px 0 0 8px;
  color: #64748b;
  font-weight: 500;
  height: 32px;
  display: flex;
  align-items: center;
}

.input-with-prefix :deep(.el-input-number) .el-input__inner {
  border-radius: 0 8px 8px 0;
}

.input-with-prefix.disabled .input-prefix {
  background: #f1f5f9;
  color: #94a3b8;
}

.price-input {
  width: 100%;
}

.range-separator {
  color: #64748b;
  font-weight: 500;
}

.filter-actions {
  display: flex;
  gap: 8px;
}

/* 套餐卡片 */
.packages-card {
  margin-bottom: 24px;
}

/* 分页样式 */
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

.packages-table {
  border-radius: 8px;
  overflow: hidden;
}

/* 套餐名称单元格 */
.package-name-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.package-name {
  font-weight: 500;
  color: #1e293b;
}

.package-id {
  font-size: 12px;
  color: #64748b;
}

/* 价格信息 */
.price-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sale-price,
.original-price,
.promo-price {
  display: flex;
  align-items: center;
  gap: 8px;
}

.price-label {
  font-size: 12px;
  color: #64748b;
  width: 40px;
}

.price-value {
  font-weight: 600;
  color: #1e293b;
}

.price-value.line-through {
  text-decoration: line-through;
  color: #94a3b8;
  font-weight: 400;
}

.price-value.promo {
  color: #ef4444;
}

/* 标签 */
.channel-tag,
.status-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  flex-wrap: nowrap;
}

.status-tag :deep(.el-tag__content) {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

/* 利润信息 */
.profit-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.cost-row,
.profit-row,
.rate-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.label {
  font-size: 12px;
  color: #64748b;
  width: 50px;
}

.value {
  font-weight: 500;
  color: #1e293b;
}

/* 操作按钮 */
.action-btns {
  display: flex;
  gap: 8px;
}

/* 详情展开区域 */
.package-detail {
  padding: 24px;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border-radius: 12px;
  margin: 8px 0;
}

.detail-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  height: 100%;
  border: 1px solid #e2e8f0;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 16px;
  font-size: 15px;
}

.detail-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.detail-item.full {
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.detail-label {
  font-size: 13px;
  color: #64748b;
}

.detail-value {
  font-size: 13px;
  color: #1e293b;
  font-weight: 500;
}

/* 关联产品区域 */
.linked-products-section {
  margin-top: 24px;
  background: white;
  border-radius: 12px;
  padding: 20px;
  border: 1px solid #e2e8f0;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.linked-table {
  border-radius: 8px;
  overflow: hidden;
}

.price-text {
  font-weight: 500;
  color: #64748b;
}

.price-text.highlight {
  color: #667eea;
  font-weight: 600;
}

.linked-empty {
  padding: 40px 0;
}

.empty-icon {
  font-size: 48px;
  color: #cbd5e1;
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

/* 导入对话框 */
.import-dialog :deep(.el-dialog__body) {
  padding: 24px;
}

.upload-area {
  width: 100%;
}

.upload-area :deep(.el-upload-dragger) {
  width: 100%;
  padding: 40px;
  border-radius: 12px;
  border: 2px dashed #e2e8f0;
  background: #f8fafc;
}

.upload-area :deep(.el-upload-dragger:hover) {
  border-color: #667eea;
  background: rgba(102, 126, 234, 0.05);
}

.upload-icon {
  font-size: 48px;
  color: #cbd5e1;
  margin-bottom: 16px;
}

.upload-text {
  font-size: 14px;
  color: #64748b;
}

.upload-text em {
  color: #667eea;
  font-style: normal;
  font-weight: 500;
}

.upload-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 16px;
  font-size: 13px;
  color: #64748b;
}

/* 导入预览 */
.import-preview {
  margin-top: 24px;
}

.preview-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 16px;
  font-size: 16px;
}

.preview-stats {
  margin-bottom: 20px;
}

.preview-stat {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: #f8fafc;
  border-radius: 12px;
}

.preview-stat .stat-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 20px;
}

.preview-stat .stat-icon.blue {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
}

.preview-stat .stat-icon.green {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
}

.preview-stat .stat-icon.red {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
}

.preview-stat .stat-info {
  flex: 1;
}

.preview-stat .stat-value {
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 2px;
}

.preview-stat .stat-label {
  font-size: 12px;
  color: #64748b;
}

.preview-alert {
  margin-bottom: 20px;
}

.error-item {
  font-size: 13px;
  margin: 4px 0;
}

.more-errors {
  font-size: 13px;
  color: #64748b;
  margin-top: 8px;
}

.preview-table {
  border-radius: 8px;
  overflow: hidden;
}

.price-tag {
  font-weight: 500;
  color: #667eea;
}

/* 关联产品对话框 */
.link-dialog :deep(.el-dialog__body) {
  padding: 24px;
}

.link-form {
  padding: 8px 0;
}

.product-select {
  width: 100%;
}

.product-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.product-name {
  font-weight: 500;
}

.product-cost {
  color: #64748b;
  font-size: 13px;
}

.quantity-input,
.cost-input {
  width: 100%;
}

/* 编辑对话框 */
.edit-dialog :deep(.el-dialog__body) {
  padding: 24px;
}

.edit-form {
  padding: 8px 0;
}

.form-section {
  margin-bottom: 24px;
}

.form-section .section-title {
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e2e8f0;
}

.full-width {
  width: 100%;
}

.info-alert {
  margin-bottom: 16px;
}

.add-product-btn {
  margin-bottom: 16px;
}

.linked-products-table {
  border-radius: 8px;
  overflow: hidden;
}

/* 统计对话框 */
.statistics-dialog :deep(.el-dialog__body) {
  padding: 24px;
}

.statistics-content {
  padding: 8px 0;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 32px;
}

.stat-item-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: #f8fafc;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}

.stat-item-card .stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 24px;
}

.stat-item-card .stat-icon.blue {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
}

.stat-item-card .stat-icon.green {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
}

.stat-item-card .stat-icon.gray {
  background: linear-gradient(135deg, #64748b 0%, #475569 100%);
}

.stat-item-card .stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 4px;
}

.stat-item-card .stat-label {
  font-size: 13px;
  color: #64748b;
}

.channel-stats {
  margin-top: 24px;
}

.channel-stats .section-title {
  margin-bottom: 16px;
}

.channel-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.channel-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: white;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}

.channel-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 24px;
}

.channel-icon.live {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
}

.channel-icon.online {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
}

.channel-icon.all {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
}

.channel-value {
  font-size: 24px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 4px;
}

.channel-label {
  font-size: 13px;
  color: #64748b;
}

/* 文本样式 */
.text-success {
  color: #10b981;
}

.text-danger {
  color: #ef4444;
}

.text-warning {
  color: #f59e0b;
}

.text-primary {
  color: #3b82f6;
}

/* 响应式 - 平板 */
@media (max-width: 1200px) {
  .douyin-view {
    padding: 20px;
  }

  .stats-row .el-col {
    margin-bottom: 16px;
  }

  .stats-grid,
  .channel-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .package-dialog :deep(.el-dialog) {
    width: 90% !important;
    max-width: 800px;
  }
}

/* 响应式 - 手机 */
@media (max-width: 768px) {
  .douyin-view {
    padding: 12px;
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

  .stats-grid,
  .channel-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .stat-card {
    padding: 16px;
  }

  .stat-icon {
    width: 44px;
    height: 44px;
  }

  .stat-value {
    font-size: 22px;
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
    flex-wrap: nowrap;
  }

  .filter-actions .el-button {
    flex: 1;
    padding: 10px 16px;
  }

  .price-range {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }

  .range-separator {
    text-align: center;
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

  /* 对话框移动端优化 */
  .package-dialog :deep(.el-dialog) {
    width: 95% !important;
    max-width: none;
    margin: 10px auto;
  }

  .package-dialog :deep(.el-dialog__body) {
    padding: 16px;
    max-height: calc(80vh - 120px);
    overflow-y: auto;
  }

  .package-form :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  .package-form :deep(.el-form-item__label) {
    font-size: 13px;
  }

  .package-form :deep(.el-row) {
    flex-direction: column;
  }

  .package-form :deep(.el-col-12) {
    width: 100%;
    max-width: 100%;
    flex: 0 0 100%;
    padding: 0 !important;
  }

  /* 产品关联表格 */
  .linked-products-section {
    padding: 12px;
  }

  .linked-products-section :deep(.el-table) {
    font-size: 12px;
  }

  .product-select-row {
    flex-wrap: wrap;
    gap: 8px;
  }

  .product-select-row .el-select,
  .product-select-row .el-input-number {
    width: 100%;
  }

  /* 渠道设置卡片 */
  .channel-card {
    padding: 16px;
  }

  .channel-header {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }

  .channel-info {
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
}

/* 响应式 - 小屏手机 */
@media (max-width: 480px) {
  .douyin-view {
    padding: 8px;
  }

  .stat-card {
    padding: 14px;
  }

  .stat-icon {
    width: 40px;
    height: 40px;
  }

  .stat-value {
    font-size: 20px;
  }

  .stat-label {
    font-size: 11px;
  }

  .package-card {
    padding: 12px;
  }

  .package-name {
    font-size: 14px;
  }

  .package-price {
    font-size: 18px;
  }

  .filter-actions {
    flex-wrap: wrap;
  }

  .filter-actions .el-button {
    min-width: calc(50% - 4px);
  }

  /* 移动端卡片列表样式 */
  .mobile-card-list {
    display: block;
  }

  .mobile-package-card {
    background: white;
    border-radius: var(--radius-md);
    padding: 16px;
    margin-bottom: 12px;
    box-shadow: var(--shadow-sm);
    border: 1px solid var(--slate-200);
    transition: all 0.2s ease;
  }

  .mobile-package-card:active {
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

  .mobile-package-name {
    font-size: 16px;
    font-weight: 600;
    color: var(--slate-800);
    flex: 1;
    word-break: break-all;
  }

  .mobile-status-tag {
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

  .mobile-empty {
    padding: 40px 0;
  }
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

  /* 统计卡片移动端优化 */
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

  /* 筛选栏移动端优化 */
  .filter-card {
    margin-bottom: 12px;
  }

  .filter-card :deep(.el-card__body) {
    padding: 12px;
  }

  .filter-card .el-row {
    margin: 0 !important;
  }

  .filter-card .el-col {
    padding: 4px !important;
  }

  .filter-input,
  .filter-select {
    margin-bottom: 0;
    width: 100%;
  }

  .price-range {
    flex-direction: row;
    gap: 8px;
  }

  .price-range .input-with-prefix {
    flex: 1;
  }

  .range-separator {
    padding: 0 4px;
  }

  .filter-actions {
    margin-top: 8px;
    justify-content: stretch;
  }

  .filter-actions .el-button {
    flex: 1;
  }

  /* 移动端卡片列表 */
  .mobile-card-list {
    display: block;
    padding: 0 4px;
  }

  .mobile-package-card {
    padding: 14px;
    margin-bottom: 10px;
  }

  .mobile-package-name {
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
  .douyin-view {
    padding: 8px;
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

  .package-card {
    padding: 12px;
  }

  .package-name {
    font-size: 14px;
  }

  .package-price {
    font-size: 18px;
  }

  .filter-card :deep(.el-card__body) {
    padding: 8px;
  }

  .filter-card .el-col {
    padding: 3px !important;
  }

  .filter-actions {
    flex-wrap: wrap;
    gap: 6px;
  }

  .filter-actions .el-button {
    min-width: calc(50% - 3px);
    flex: none;
  }
}

/* ==================== 移动端编辑抽屉样式 ==================== */
.mobile-edit-drawer :deep(.el-drawer__header),
.mobile-link-drawer :deep(.el-drawer__header) {
  margin-bottom: 0;
  padding: 16px 20px;
  border-bottom: 1px solid var(--slate-200);
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.mobile-edit-drawer :deep(.el-drawer__header span),
.mobile-link-drawer :deep(.el-drawer__header span) {
  font-size: 18px;
  font-weight: 600;
  color: var(--slate-800);
}

.mobile-edit-drawer :deep(.el-drawer__body),
.mobile-link-drawer :deep(.el-drawer__body) {
  padding: 0;
  background: var(--slate-50);
}

.mobile-edit-content,
.mobile-link-content {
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

.product-count {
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

.mobile-form-row .mobile-form-item.third {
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

/* 关联产品列表 */
.mobile-linked-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mobile-linked-item {
  background: var(--slate-50);
  border-radius: 12px;
  padding: 16px;
  border: 1px solid var(--slate-200);
}

.mobile-linked-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.mobile-linked-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--slate-800);
}

.mobile-linked-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mobile-linked-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mobile-linked-label {
  font-size: 13px;
  color: var(--slate-500);
}

.mobile-linked-value {
  font-size: 14px;
  color: var(--slate-700);
  font-weight: 500;
}

.mobile-linked-value.highlight {
  color: #059669;
  font-weight: 600;
}

.mobile-add-product-btn {
  width: 100%;
  margin-bottom: 16px;
  height: 44px;
}

.mobile-info-alert {
  margin-bottom: 16px;
}

.mobile-linked-empty {
  padding: 32px 0;
}

.mobile-empty-icon {
  font-size: 48px;
  color: var(--slate-300);
}

/* 成本显示 */
.mobile-cost-display {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 10px 16px;
  background: var(--slate-100);
  border-radius: 8px;
  height: 40px;
}

.cost-prefix {
  font-size: 14px;
  color: var(--slate-500);
}

.cost-value {
  font-size: 16px;
  font-weight: 600;
  color: var(--slate-700);
}

/* 产品选项 */
.mobile-product-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mobile-product-name {
  flex: 1;
}

.mobile-product-cost {
  color: #059669;
  font-weight: 600;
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

/* 桌面端和移动端显示控制 - 默认桌面端显示 */
.desktop-only {
  display: block;
}

.mobile-only {
  display: none;
}

/* 桌面端隐藏移动端元素 */
@media (min-width: 769px) {
  .mobile-only,
  .mobile-edit-drawer,
  .mobile-link-drawer {
    display: none !important;
  }

  .desktop-only {
    display: block !important;
  }
}
</style>
