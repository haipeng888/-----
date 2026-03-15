<template>
  <div class="calculator-view">
    <el-row :gutter="24">
      <!-- 左侧：测算区域 -->
      <el-col :xs="24" :sm="24" :md="16" :lg="16">
        <!-- 测算类型选择 -->
        <el-card class="type-selector-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <div class="header-left">
                <el-icon class="header-icon"><Switch /></el-icon>
                <span>选择测算类型</span>
              </div>
            </div>
          </template>
          <div class="type-selector">
            <div
              v-for="type in calculationTypes"
              :key="type.value"
              class="type-option"
              :class="{ active: calculationType === type.value }"
              @click="calculationType = type.value"
            >
              <div class="type-info">
                <div class="type-name">{{ type.label }}</div>
                <div class="type-desc">{{ type.description }}</div>
              </div>
            </div>
          </div>
        </el-card>

        <!-- 单品测算 -->
        <template v-if="calculationType === 'single'">
          <el-card class="calculation-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <div class="header-left">
                  <div class="header-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                    <el-icon><Goods /></el-icon>
                  </div>
                  <span>单品毛利测算</span>
                </div>
                <div class="header-actions">
                  <el-button type="primary" @click="saveSingleCalculation" :icon="DocumentChecked">
                    保存测算
                  </el-button>
                  <el-button @click="addToComparison" :icon="Plus">
                    加入对比
                  </el-button>
                </div>
              </div>
            </template>
            
            <div class="calculation-form">
              <el-form :model="singleForm" label-width="100px">
                <el-form-item label="选择产品">
                  <el-select 
                    v-model="singleForm.productId" 
                    placeholder="请选择产品" 
                    filterable
                    @change="onProductSelect"
                    class="product-select"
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

                <el-row :gutter="20">
                  <el-col :span="12">
                    <el-form-item label="销售价">
                      <div class="input-with-prefix">
                        <span class="input-prefix">¥</span>
                        <el-input-number 
                          v-model="singleForm.salePrice" 
                          :min="0" 
                          :precision="2"
                          class="price-input"
                        />
                      </div>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="成本价">
                      <div class="input-with-prefix disabled">
                        <span class="input-prefix">¥</span>
                        <el-input-number 
                          v-model="singleForm.costPrice" 
                          :min="0" 
                          :precision="2"
                          disabled
                          class="price-input"
                        />
                      </div>
                    </el-form-item>
                  </el-col>
                </el-row>

                <el-form-item label="目标毛利率">
                  <div class="slider-section">
                    <el-slider v-model="singleForm.targetProfitRate" :max="90" />
                    <el-input v-model="singleForm.targetProfitRate" class="rate-input" />
                    <span class="rate-unit">%</span>
                    <el-button type="primary" :icon="Refresh" @click="calculateReversePrice" class="reverse-btn">
                      反推售价
                    </el-button>
                  </div>
                </el-form-item>
              </el-form>
            </div>

            <!-- 测算结果 -->
            <div class="result-section">
              <div class="result-header">
                <el-icon><DataAnalysis /></el-icon>
                <span>测算结果</span>
              </div>
              <el-row :gutter="16">
                <el-col :xs="24" :sm="8" :md="8" :lg="8">
                  <div class="result-card" :class="getProfitCardClass(singleResult.profit)">
                    <div class="result-icon">
                      <el-icon><Coin /></el-icon>
                    </div>
                    <div class="result-content">
                      <div class="result-label">毛利额</div>
                      <div class="result-value">¥{{ singleResult.profit.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
                <el-col :xs="24" :sm="8" :md="8" :lg="8">
                  <div class="result-card" :class="getProfitRateCardClass(singleResult.profitRate)">
                    <div class="result-icon">
                      <el-icon><TrendCharts /></el-icon>
                    </div>
                    <div class="result-content">
                      <div class="result-label">毛利率</div>
                      <div class="result-value">{{ singleResult.profitRate.toFixed(2) }}%</div>
                    </div>
                  </div>
                </el-col>
                <el-col :xs="24" :sm="8" :md="8" :lg="8">
                  <div class="result-card info">
                    <div class="result-icon">
                      <el-icon><PieChart /></el-icon>
                    </div>
                    <div class="result-content">
                      <div class="result-label">成本占比</div>
                      <div class="result-value">{{ singleResult.costRatio.toFixed(2) }}%</div>
                    </div>
                  </div>
                </el-col>
              </el-row>
            </div>
          </el-card>
        </template>

        <!-- 套餐测算 -->
        <template v-if="calculationType === 'combo'">
          <el-card class="calculation-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <div class="header-left">
                  <div class="header-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
                    <el-icon><Box /></el-icon>
                  </div>
                  <span>套餐毛利测算</span>
                </div>
                <div class="header-actions">
                  <el-button type="primary" @click="saveComboCalculation" :icon="DocumentChecked">
                    保存测算
                  </el-button>
                  <el-button @click="addToComparison" :icon="Plus">
                    加入对比
                  </el-button>
                </div>
              </div>
            </template>

            <div class="calculation-form">
              <el-form label-width="100px">
                <el-form-item label="套餐名称">
                  <el-input v-model="comboForm.name" placeholder="输入套餐名称" class="name-input" />
                </el-form-item>

                <el-form-item label="套餐内容">
                  <div class="combo-items-section">
                    <div v-for="(item, index) in comboForm.items" :key="index" class="combo-item-row">
                      <el-select 
                        v-model="item.productId" 
                        placeholder="选择产品" 
                        filterable
                        @change="(val: string) => onComboProductSelect(index, val)"
                        class="product-select-small"
                      >
                        <el-option
                          v-for="product in productStore.products"
                          :key="product.id"
                          :label="product.name"
                          :value="product.id"
                        />
                      </el-select>
                      <el-input-number v-model="item.quantity" :min="1" class="quantity-input" />
                      <div class="input-with-prefix small">
                        <span class="input-prefix">¥</span>
                        <el-input-number v-model="item.unitPrice" :min="0" :precision="2" class="price-input-small" placeholder="单价" />
                      </div>
                      <el-button type="danger" :icon="Delete" circle @click="removeComboItem(index)" class="delete-btn" />
                    </div>
                    <el-button type="primary" :icon="Plus" @click="addComboItem" class="add-btn">
                      添加产品
                    </el-button>
                  </div>
                </el-form-item>

                <el-row :gutter="20">
                  <el-col :span="12">
                    <el-form-item label="销售渠道">
                      <el-select v-model="comboForm.channel" class="channel-select">
                        <el-option
                          v-for="channel in channels"
                          :key="channel.type"
                          :label="channel.name"
                          :value="channel.type"
                        />
                      </el-select>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="渠道扣点">
                      <div class="input-with-suffix">
                        <el-input-number 
                          v-model="currentChannel.commissionRate" 
                          :min="0" 
                          :max="100"
                          class="rate-input"
                        />
                        <span class="input-suffix">%</span>
                      </div>
                    </el-form-item>
                  </el-col>
                </el-row>

                <el-form-item label="套餐售价">
                  <div class="input-with-prefix">
                    <span class="input-prefix">¥</span>
                    <el-input-number 
                      v-model="comboForm.salePrice" 
                      :min="0" 
                      :precision="2"
                      class="price-input"
                    />
                  </div>
                </el-form-item>
              </el-form>
            </div>

            <!-- 测算结果 -->
            <div class="result-section">
              <div class="result-header">
                <el-icon><DataAnalysis /></el-icon>
                <span>测算结果</span>
              </div>
              <el-row :gutter="16">
                <el-col :span="6">
                  <div class="result-card info">
                    <div class="result-icon"><el-icon><Wallet /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">套餐成本</div>
                      <div class="result-value">¥{{ comboResult.totalCost.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="result-card danger">
                    <div class="result-icon"><el-icon><Remove /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">渠道扣费</div>
                      <div class="result-value">-¥{{ comboResult.channelFee.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="result-card success">
                    <div class="result-icon"><el-icon><Money /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">实际收入</div>
                      <div class="result-value">¥{{ comboResult.actualIncome.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="result-card" :class="getProfitCardClass(comboResult.profit)">
                    <div class="result-icon"><el-icon><Coin /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">毛利</div>
                      <div class="result-value">¥{{ comboResult.profit.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
              </el-row>
              <el-row :gutter="16" class="mt-4">
                <el-col :span="12">
                  <div class="result-card" :class="getProfitRateCardClass(comboResult.profitRate)">
                    <div class="result-icon"><el-icon><TrendCharts /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">毛利率</div>
                      <div class="result-value">{{ comboResult.profitRate.toFixed(2) }}%</div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="12">
                  <div class="result-card" :class="getProfitRateCardClass(comboResult.netProfitRate)">
                    <div class="result-icon"><el-icon><DataLine /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">净利率</div>
                      <div class="result-value">{{ comboResult.netProfitRate.toFixed(2) }}%</div>
                    </div>
                  </div>
                </el-col>
              </el-row>
            </div>
          </el-card>
        </template>

        <!-- 抖音团购测算 -->
        <template v-if="calculationType === 'douyin'">
          <el-card class="calculation-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <div class="header-left">
                  <div class="header-icon" style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);">
                    <el-icon><VideoCamera /></el-icon>
                  </div>
                  <span>抖音团购毛利测算</span>
                </div>
                <div class="header-actions">
                  <el-button type="primary" @click="saveDouyinCalculation" :icon="DocumentChecked">
                    保存测算
                  </el-button>
                  <el-button @click="addToComparison" :icon="Plus">
                    加入对比
                  </el-button>
                </div>
              </div>
            </template>

            <div class="calculation-form">
              <el-form label-width="120px">
                <el-form-item label="选择抖音套餐">
                  <el-select
                    v-model="douyinForm.packageId"
                    placeholder="请选择抖音团购套餐"
                    filterable
                    @change="onDouyinPackageSelect"
                    class="package-select"
                  >
                    <el-option
                      v-for="pkg in douyinStore.onlinePackages"
                      :key="pkg.id"
                      :label="pkg.name"
                      :value="pkg.id"
                    >
                      <div class="package-option">
                        <span class="package-name">{{ pkg.name }}</span>
                        <span class="package-price">¥{{ pkg.salePrice.toFixed(2) }}</span>
                      </div>
                    </el-option>
                  </el-select>
                </el-form-item>

                <el-row :gutter="20">
                  <el-col :span="12">
                    <el-form-item label="售价">
                      <div class="input-with-prefix disabled">
                        <span class="input-prefix">¥</span>
                        <el-input-number
                          v-model="douyinForm.salePrice"
                          :min="0"
                          :precision="2"
                          disabled
                          class="price-input"
                        />
                      </div>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="成本">
                      <div class="input-with-prefix disabled">
                        <span class="input-prefix">¥</span>
                        <el-input-number
                          v-model="douyinForm.cost"
                          :min="0"
                          :precision="2"
                          disabled
                          class="price-input"
                        />
                      </div>
                    </el-form-item>
                  </el-col>
                </el-row>

                <el-row :gutter="20">
                  <el-col :span="12">
                    <el-form-item label="渠道扣点">
                      <div class="input-with-suffix">
                        <el-input-number
                          v-model="douyinForm.commissionRate"
                          :min="0"
                          :max="100"
                          class="rate-input"
                        />
                        <span class="input-suffix">%</span>
                      </div>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="投放渠道">
                      <el-input v-model="douyinForm.channel" disabled class="channel-input" />
                    </el-form-item>
                  </el-col>
                </el-row>
              </el-form>
            </div>

            <!-- 关联产品明细 - 桌面端 -->
            <div class="linked-products-section desktop-only" v-if="douyinForm.linkedProducts.length > 0">
              <div class="section-header">
                <el-icon><List /></el-icon>
                <span>套餐包含产品</span>
              </div>
              <el-table :data="douyinForm.linkedProducts" class="products-table" size="small">
                <el-table-column prop="productName" label="产品名称" min-width="150" />
                <el-table-column prop="quantity" label="数量" width="80" align="center" />
                <el-table-column prop="unitCost" label="单位成本" width="120" align="right">
                  <template #default="{ row }">
                    <span class="price-tag">¥{{ row.unitCost.toFixed(2) }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="小计" width="120" align="right">
                  <template #default="{ row }">
                    <span class="price-tag highlight">¥{{ (row.unitCost * row.quantity).toFixed(2) }}</span>
                  </template>
                </el-table-column>
              </el-table>
            </div>

            <!-- 关联产品明细 - 移动端卡片 -->
            <div class="linked-products-section mobile-only" v-if="douyinForm.linkedProducts.length > 0">
              <div class="section-header">
                <el-icon><List /></el-icon>
                <span>套餐包含产品</span>
              </div>
              <div class="mobile-product-list">
                <div
                  v-for="(row, index) in douyinForm.linkedProducts"
                  :key="index"
                  class="mobile-linked-product-card"
                >
                  <div class="mobile-linked-product-name">{{ row.productName }}</div>
                  <div class="mobile-linked-product-info">
                    <div class="mobile-info-item">
                      <span class="mobile-info-label">数量</span>
                      <span class="mobile-info-value">{{ row.quantity }}</span>
                    </div>
                    <div class="mobile-info-item">
                      <span class="mobile-info-label">单位成本</span>
                      <span class="mobile-info-value price-tag">¥{{ row.unitCost.toFixed(2) }}</span>
                    </div>
                    <div class="mobile-info-item">
                      <span class="mobile-info-label">小计</span>
                      <span class="mobile-info-value price-tag highlight">¥{{ (row.unitCost * row.quantity).toFixed(2) }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 测算结果 -->
            <div class="result-section">
              <div class="result-header">
                <el-icon><DataAnalysis /></el-icon>
                <span>测算结果</span>
              </div>
              <el-row :gutter="16">
                <el-col :span="6">
                  <div class="result-card info">
                    <div class="result-icon"><el-icon><Wallet /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">套餐成本</div>
                      <div class="result-value">¥{{ douyinResult.cost.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="result-card danger">
                    <div class="result-icon"><el-icon><Remove /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">渠道扣费</div>
                      <div class="result-value">-¥{{ douyinResult.channelFee.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="result-card success">
                    <div class="result-icon"><el-icon><Money /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">实际收入</div>
                      <div class="result-value">¥{{ douyinResult.actualIncome.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="result-card" :class="getProfitCardClass(douyinResult.profit)">
                    <div class="result-icon"><el-icon><Coin /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">毛利</div>
                      <div class="result-value">¥{{ douyinResult.profit.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
              </el-row>
              <el-row :gutter="16" class="mt-4">
                <el-col :span="12">
                  <div class="result-card" :class="getProfitRateCardClass(douyinResult.profitRate)">
                    <div class="result-icon"><el-icon><TrendCharts /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">毛利率</div>
                      <div class="result-value">{{ douyinResult.profitRate.toFixed(2) }}%</div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="12">
                  <div class="result-card" :class="getProfitRateCardClass(douyinResult.netProfitRate)">
                    <div class="result-icon"><el-icon><DataLine /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">净利率</div>
                      <div class="result-value">{{ douyinResult.netProfitRate.toFixed(2) }}%</div>
                    </div>
                  </div>
                </el-col>
              </el-row>
            </div>
          </el-card>
        </template>

        <!-- 盈亏平衡测算 -->
        <template v-if="calculationType === 'break_even'">
          <el-card class="calculation-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <div class="header-left">
                  <div class="header-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);">
                    <el-icon><ScaleToOriginal /></el-icon>
                  </div>
                  <span>盈亏平衡点测算</span>
                </div>
                <div class="header-actions">
                  <el-button type="primary" @click="saveBreakEvenCalculation" :icon="DocumentChecked">
                    保存测算
                  </el-button>
                  <el-button @click="addToComparison" :icon="Plus">
                    加入对比
                  </el-button>
                </div>
              </div>
            </template>

            <div class="calculation-form">
              <el-form label-width="120px">
                <el-form-item label="固定成本">
                  <div class="cost-items-section">
                    <div v-for="(cost, index) in breakEvenForm.fixedCosts" :key="index" class="cost-item-row">
                      <el-input v-model="cost.name" placeholder="成本项名称" class="cost-name-input" />
                      <div class="input-with-prefix small">
                        <span class="input-prefix">¥</span>
                        <el-input-number v-model="cost.amount" :min="0" :precision="2" class="cost-amount-input" />
                      </div>
                      <el-select v-model="cost.period" class="period-select">
                        <el-option label="日" value="daily" />
                        <el-option label="月" value="monthly" />
                        <el-option label="年" value="yearly" />
                      </el-select>
                      <el-button type="danger" :icon="Delete" circle @click="removeFixedCost(index)" class="delete-btn" />
                    </div>
                    <el-button type="primary" :icon="Plus" @click="addFixedCost" class="add-btn">
                      添加固定成本
                    </el-button>
                  </div>
                </el-form-item>

                <el-row :gutter="20">
                  <el-col :span="12">
                    <el-form-item label="单位变动成本">
                      <div class="input-with-prefix">
                        <span class="input-prefix">¥</span>
                        <el-input-number 
                          v-model="breakEvenForm.variableCostPerUnit" 
                          :min="0" 
                          :precision="2"
                          class="price-input"
                        />
                      </div>
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="单位售价">
                      <div class="input-with-prefix">
                        <span class="input-prefix">¥</span>
                        <el-input-number 
                          v-model="breakEvenForm.salePricePerUnit" 
                          :min="0" 
                          :precision="2"
                          class="price-input"
                        />
                      </div>
                    </el-form-item>
                  </el-col>
                </el-row>

                <el-form-item label="测算周期">
                  <el-radio-group v-model="breakEvenForm.period" class="period-radio">
                    <el-radio-button label="daily">日</el-radio-button>
                    <el-radio-button label="monthly">月</el-radio-button>
                  </el-radio-group>
                </el-form-item>
              </el-form>
            </div>

            <!-- 测算结果 -->
            <div class="result-section">
              <div class="result-header">
                <el-icon><DataAnalysis /></el-icon>
                <span>盈亏平衡分析</span>
              </div>
              <el-row :gutter="16">
                <el-col :span="8">
                  <div class="result-card highlight">
                    <div class="result-icon"><el-icon><Sell /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">盈亏平衡销量</div>
                      <div class="result-value">{{ breakEvenResult.breakEvenUnits }} 份</div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="8">
                  <div class="result-card highlight">
                    <div class="result-icon"><el-icon><Money /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">盈亏平衡收入</div>
                      <div class="result-value">¥{{ breakEvenResult.breakEvenRevenue.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="8">
                  <div class="result-card" :class="getSafetyMarginCardClass(breakEvenResult.safetyMarginRate)">
                    <div class="result-icon"><el-icon><Warning /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">安全边际率</div>
                      <div class="result-value">{{ breakEvenResult.safetyMarginRate.toFixed(2) }}%</div>
                    </div>
                  </div>
                </el-col>
              </el-row>
            </div>
          </el-card>
        </template>

        <!-- 固定成本分摊 -->
        <template v-if="calculationType === 'fixed_cost'">
          <el-card class="calculation-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <div class="header-left">
                  <div class="header-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);">
                    <el-icon><Share /></el-icon>
                  </div>
                  <span>固定成本分摊测算</span>
                </div>
                <div class="header-actions">
                  <el-button type="primary" @click="saveFixedCostCalculation" :icon="DocumentChecked">
                    保存测算
                  </el-button>
                  <el-button @click="addToComparison" :icon="Plus">
                    加入对比
                  </el-button>
                </div>
              </div>
            </template>

            <div class="calculation-form">
              <el-form label-width="120px">
                <el-form-item label="固定成本">
                  <div class="cost-items-section">
                    <div v-for="(cost, index) in fixedCostForm.costs" :key="index" class="cost-item-row">
                      <el-input v-model="cost.name" placeholder="成本项名称" class="cost-name-input" />
                      <div class="input-with-prefix small">
                        <span class="input-prefix">¥</span>
                        <el-input-number v-model="cost.amount" :min="0" :precision="2" class="cost-amount-input" />
                      </div>
                      <el-select v-model="cost.period" class="period-select">
                        <el-option label="日" value="daily" />
                        <el-option label="月" value="monthly" />
                        <el-option label="年" value="yearly" />
                      </el-select>
                      <el-button type="danger" :icon="Delete" circle @click="removeFixedCostAllocation(index)" class="delete-btn" />
                    </div>
                    <el-button type="primary" :icon="Plus" @click="addFixedCostAllocation" class="add-btn">
                      添加固定成本
                    </el-button>
                  </div>
                </el-form-item>

                <el-row :gutter="20">
                  <el-col :span="12">
                    <el-form-item label="日销量预估">
                      <el-input-number 
                        v-model="fixedCostForm.dailySalesVolume" 
                        :min="1"
                        class="volume-input"
                      />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="分摊周期">
                      <el-radio-group v-model="fixedCostForm.period" class="period-radio">
                        <el-radio-button label="daily">日</el-radio-button>
                        <el-radio-button label="monthly">月</el-radio-button>
                      </el-radio-group>
                    </el-form-item>
                  </el-col>
                </el-row>
              </el-form>
            </div>

            <!-- 测算结果 -->
            <div class="result-section">
              <div class="result-header">
                <el-icon><DataAnalysis /></el-icon>
                <span>分摊结果</span>
              </div>
              <el-row :gutter="16">
                <el-col :span="8">
                  <div class="result-card info">
                    <div class="result-icon"><el-icon><Wallet /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">总固定成本</div>
                      <div class="result-value">¥{{ fixedCostResult.totalFixedCost.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="8">
                  <div class="result-card highlight">
                    <div class="result-icon"><el-icon><Coin /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">单位分摊成本</div>
                      <div class="result-value">¥{{ fixedCostResult.costPerUnit.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
                <el-col :span="8">
                  <div class="result-card info">
                    <div class="result-icon"><el-icon><Calendar /></el-icon></div>
                    <div class="result-content">
                      <div class="result-label">月分摊成本</div>
                      <div class="result-value">¥{{ fixedCostResult.monthlyAllocation.toFixed(2) }}</div>
                    </div>
                  </div>
                </el-col>
              </el-row>
            </div>
          </el-card>
        </template>

        <!-- 多方案对比 -->
        <el-card v-if="calculationsStore.comparisonSchemes.length > 0" class="comparison-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <div class="header-left">
                <div class="header-icon" style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);">
                  <el-icon><Histogram /></el-icon>
                </div>
                <span>方案对比</span>
              </div>
              <el-button type="danger" :icon="Delete" @click="clearComparison" plain>
                清空对比
              </el-button>
            </div>
          </template>
          
          <!-- 方案对比表格 - 桌面端 -->
          <el-table :data="calculationsStore.comparisonSchemes" class="comparison-table desktop-only">
            <el-table-column prop="name" label="方案名称" min-width="150" show-overflow-tooltip />
            <el-table-column prop="record.result.profit" label="毛利" width="120" align="right">
              <template #default="{ row }">
                <span :class="getProfitClass(row.record.result.profit)" class="profit-value">
                  ¥{{ row.record.result.profit.toFixed(2) }}
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="record.result.profitRate" label="毛利率" width="100" align="right">
              <template #default="{ row }">
                <span :class="getProfitRateClass(row.record.result.profitRate)" class="profit-rate-value">
                  {{ row.record.result.profitRate.toFixed(2) }}%
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="record.result.revenue" label="收入" width="120" align="right">
              <template #default="{ row }">
                <span class="revenue-value">¥{{ row.record.result.revenue.toFixed(2) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="80" align="center" fixed="right">
              <template #default="{ row }">
                <el-button type="danger" :icon="Delete" circle size="small" @click="removeFromComparison(row.id)" />
              </template>
            </el-table-column>
          </el-table>

          <!-- 方案对比卡片 - 移动端 -->
          <div class="mobile-comparison-list mobile-only">
            <div
              v-for="row in calculationsStore.comparisonSchemes"
              :key="row.id"
              class="mobile-comparison-card"
            >
              <div class="mobile-comparison-header">
                <span class="mobile-comparison-name">{{ row.name }}</span>
                <el-button type="danger" :icon="Delete" circle size="small" @click="removeFromComparison(row.id)" />
              </div>
              <div class="mobile-comparison-body">
                <div class="mobile-comparison-item">
                  <span class="mobile-comparison-label">毛利</span>
                  <span :class="getProfitClass(row.record.result.profit)" class="mobile-comparison-value">
                    ¥{{ row.record.result.profit.toFixed(2) }}
                  </span>
                </div>
                <div class="mobile-comparison-item">
                  <span class="mobile-comparison-label">毛利率</span>
                  <span :class="getProfitRateClass(row.record.result.profitRate)" class="mobile-comparison-value">
                    {{ row.record.result.profitRate.toFixed(2) }}%
                  </span>
                </div>
                <div class="mobile-comparison-item">
                  <span class="mobile-comparison-label">收入</span>
                  <span class="mobile-comparison-value revenue-value">
                    ¥{{ row.record.result.revenue.toFixed(2) }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- 对比图表 -->
          <div class="comparison-chart">
            <div ref="comparisonChartRef" style="height: 320px"></div>
          </div>
        </el-card>
      </el-col>

      <!-- 右侧：历史记录和快捷操作 -->
      <el-col :xs="24" :sm="24" :md="8" :lg="8">
        <!-- 快捷操作 -->
        <el-card class="quick-actions-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <div class="header-left">
                <el-icon class="header-icon"><Operation /></el-icon>
                <span>快捷操作</span>
              </div>
            </div>
          </template>
          <div class="quick-actions">
            <el-button type="primary" :icon="Download" class="action-btn" @click="exportToExcel">
              <div class="btn-content">
                <span class="btn-title">导出测算结果</span>
                <span class="btn-desc">导出为Excel文件</span>
              </div>
            </el-button>
            <el-button :icon="View" class="action-btn secondary" @click="showRecordsDialog = true">
              <div class="btn-content">
                <span class="btn-title">查看测算记录</span>
                <span class="btn-desc">浏览历史测算数据</span>
              </div>
            </el-button>
          </div>
        </el-card>

        <!-- 最近测算记录 -->
        <el-card class="records-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <div class="header-left">
                <el-icon class="header-icon"><Clock /></el-icon>
                <span>最近测算</span>
              </div>
              <el-tag type="info" effect="plain" class="count-tag">
                {{ calculationsStore.sortedRecords.length }} 条
              </el-tag>
            </div>
          </template>
          
          <el-empty v-if="calculationsStore.sortedRecords.length === 0" description="暂无测算记录" class="custom-empty">
            <template #image>
              <el-icon class="empty-icon"><Document /></el-icon>
            </template>
          </el-empty>
          
          <el-timeline v-else class="records-timeline">
            <el-timeline-item
              v-for="record in calculationsStore.sortedRecords.slice(0, 5)"
              :key="record.id"
              :type="record.type === 'single' ? 'primary' : record.type === 'combo' ? 'success' : 'warning'"
              :timestamp="formatTime(record.createdAt)"
              class="record-timeline-item"
            >
              <div class="record-card">
                <div class="record-header">
                  <span class="record-name">{{ record.name }}</span>
                  <el-icon v-if="record.isFavorite" class="favorite-icon"><StarFilled /></el-icon>
                </div>
                <div class="record-stats" v-if="record.result">
                  <div class="stat-item">
                    <span class="stat-label">毛利</span>
                    <span class="stat-value" :class="getProfitClass(record.result.profit)">
                      ¥{{ record.result.profit?.toFixed(2) || '0.00' }}
                    </span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">毛利率</span>
                    <span class="stat-value" :class="getProfitRateClass(record.result.profitRate)">
                      {{ record.result.profitRate?.toFixed(1) || '0.0' }}%
                    </span>
                  </div>
                </div>
                <div class="record-stats" v-else>
                  <div class="stat-item">
                    <span class="stat-label">毛利</span>
                    <span class="stat-value">¥0.00</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">毛利率</span>
                    <span class="stat-value">0.0%</span>
                  </div>
                </div>
                <div class="record-actions">
                  <el-button type="primary" link size="small" @click="loadRecord(record)">
                    <el-icon><ArrowRight /></el-icon>加载
                  </el-button>
                  <el-button type="danger" link size="small" @click="deleteRecord(record.id)">
                    <el-icon><Delete /></el-icon>删除
                  </el-button>
                </div>
              </div>
            </el-timeline-item>
          </el-timeline>

          <el-button 
            v-if="calculationsStore.sortedRecords.length > 5" 
            type="primary" 
            link 
            @click="showRecordsDialog = true"
            class="view-more-btn"
          >
            查看更多记录 <el-icon><ArrowRight /></el-icon>
          </el-button>
        </el-card>
      </el-col>
    </el-row>

    <!-- 测算记录对话框 -->
    <el-dialog v-model="showRecordsDialog" title="测算记录" width="900px" class="records-dialog">
      <!-- 桌面端表格 -->
      <el-table :data="calculationsStore.sortedRecords" class="records-table desktop-only" stripe>
        <el-table-column prop="name" label="名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="getTypeTagType(row.type)" effect="light" size="small">
              {{ getTypeLabel(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="result.profit" label="毛利" width="120" align="right">
          <template #default="{ row }">
            <span :class="getProfitClass(row.result.profit)">¥{{ row.result.profit.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="result.profitRate" label="毛利率" width="100" align="right">
          <template #default="{ row }">
            <span :class="getProfitRateClass(row.result.profitRate)">{{ row.result.profitRate.toFixed(1) }}%</span>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="时间" width="150">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="loadRecord(row)">加载</el-button>
            <el-button type="warning" link @click="calculationsStore.toggleFavorite(row.id)">
              {{ row.isFavorite ? '取消收藏' : '收藏' }}
            </el-button>
            <el-button type="danger" link @click="deleteRecord(row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 移动端卡片列表 -->
      <div class="mobile-record-list mobile-only">
        <div
          v-for="row in calculationsStore.sortedRecords"
          :key="row.id"
          class="mobile-record-card"
        >
          <div class="mobile-record-header">
            <span class="mobile-record-name">{{ row.name }}</span>
            <el-tag :type="getTypeTagType(row.type)" effect="light" size="small">
              {{ getTypeLabel(row.type) }}
            </el-tag>
          </div>
          <div class="mobile-record-body">
            <div class="mobile-record-item">
              <span class="mobile-record-label">毛利</span>
              <span :class="getProfitClass(row.result.profit)" class="mobile-record-value">
                ¥{{ row.result.profit.toFixed(2) }}
              </span>
            </div>
            <div class="mobile-record-item">
              <span class="mobile-record-label">毛利率</span>
              <span :class="getProfitRateClass(row.result.profitRate)" class="mobile-record-value">
                {{ row.result.profitRate.toFixed(1) }}%
              </span>
            </div>
            <div class="mobile-record-item">
              <span class="mobile-record-label">时间</span>
              <span class="mobile-record-value">{{ formatTime(row.createdAt) }}</span>
            </div>
          </div>
          <div class="mobile-record-footer">
            <el-button type="primary" size="small" @click="loadRecord(row)">加载</el-button>
            <el-button type="warning" size="small" @click="calculationsStore.toggleFavorite(row.id)">
              {{ row.isFavorite ? '取消收藏' : '收藏' }}
            </el-button>
            <el-button type="danger" size="small" @click="deleteRecord(row.id)">删除</el-button>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 保存测算对话框 -->
    <el-dialog v-model="showSaveDialog" title="保存测算" width="500px" class="save-dialog">
      <el-form :model="saveForm" label-width="80px" class="save-form">
        <el-form-item label="名称">
          <el-input v-model="saveForm.name" placeholder="输入测算名称" />
        </el-form-item>
        <el-form-item label="标签">
          <el-select v-model="saveForm.tags" multiple placeholder="选择标签" class="tag-select">
            <el-option
              v-for="tag in calculationsStore.tags"
              :key="tag"
              :label="tag"
              :value="tag"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="saveForm.notes" type="textarea" :rows="3" placeholder="输入备注信息" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showSaveDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Delete,
  Plus,
  DocumentChecked,
  Download,
  View,
  StarFilled,
  Refresh,
  Cpu,
  Switch,
  Goods,
  Box,
  VideoCamera,
  ScaleToOriginal,
  Share,
  Coin,
  TrendCharts,
  PieChart,
  DataAnalysis,
  Wallet,
  Remove,
  Money,
  DataLine,
  List,
  Sell,
  Warning,
  Calendar,
  Histogram,
  Operation,
  Clock,
  Document,
  ArrowRight,
} from '@element-plus/icons-vue'
import { useProductsStore } from '@/stores/products'
import { useCalculationsStore } from '@/stores/calculations'
import { useDouyinStore } from '@/stores/douyin'
import type { CalculationRecord, CalculationType, ChannelConfig } from '@/types/calculation'
import { defaultChannels } from '@/types/calculation'
import * as XLSX from 'xlsx'
import * as echarts from 'echarts'

const productStore = useProductsStore()
const calculationsStore = useCalculationsStore()
const douyinStore = useDouyinStore()

// 测算类型列表
const calculationTypes = [
  {
    value: 'single' as CalculationType,
    label: '单品测算',
    description: '单个产品的毛利计算',
    icon: 'Goods',
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  },
  {
    value: 'combo' as CalculationType,
    label: '套餐测算',
    description: '组合套餐的毛利分析',
    icon: 'Box',
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  },
  {
    value: 'douyin' as CalculationType,
    label: '抖音团购',
    description: '抖音渠道毛利测算',
    icon: 'VideoCamera',
    gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  },
  {
    value: 'break_even' as CalculationType,
    label: '盈亏平衡',
    description: '盈亏平衡点分析',
    icon: 'ScaleToOriginal',
    gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  },
  {
    value: 'fixed_cost' as CalculationType,
    label: '固定成本',
    description: '固定成本分摊计算',
    icon: 'Share',
    gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  },
]

// 测算类型
const calculationType = ref<CalculationType>('single')

// 渠道配置
const channels = ref<ChannelConfig[]>(defaultChannels)

// 单品测算表单
const singleForm = reactive({
  productId: '',
  productName: '',
  salePrice: 0,
  costPrice: 0,
  targetProfitRate: 30,
})

// 单品测算结果
const singleResult = reactive({
  profit: 0,
  profitRate: 0,
  costRatio: 0,
})

// 套餐测算表单
const comboForm = reactive({
  name: '',
  items: [] as { productId: string; productName: string; quantity: number; unitPrice: number; unitCost: number }[],
  channel: 'meituan' as const,
  salePrice: 0,
})

// 当前渠道配置
const currentChannel = computed(() => {
  return channels.value.find(c => c.type === comboForm.channel) || channels.value[0]
})

// 套餐测算结果
const comboResult = reactive({
  totalCost: 0,
  channelFee: 0,
  actualIncome: 0,
  profit: 0,
  profitRate: 0,
  netProfitRate: 0,
})

// 盈亏平衡表单
const breakEvenForm = reactive({
  fixedCosts: [{ name: '房租', amount: 5000, period: 'monthly' as const }],
  variableCostPerUnit: 8,
  salePricePerUnit: 18,
  period: 'monthly' as const,
})

// 盈亏平衡结果
const breakEvenResult = reactive({
  breakEvenUnits: 0,
  breakEvenRevenue: 0,
  safetyMarginRate: 0,
})

// 固定成本分摊表单
const fixedCostForm = reactive({
  costs: [{ name: '房租', amount: 5000, period: 'monthly' as const }],
  dailySalesVolume: 100,
  period: 'daily' as const,
})

// 固定成本分摊结果
const fixedCostResult = reactive({
  totalFixedCost: 0,
  costPerUnit: 0,
  monthlyAllocation: 0,
})

// 抖音团购测算表单
const douyinForm = reactive({
  packageId: '',
  salePrice: 0,
  cost: 0,
  commissionRate: 5,
  channel: '',
  linkedProducts: [] as { productId: string; productName: string; quantity: number; unitCost: number }[],
})

// 抖音团购测算结果
const douyinResult = reactive({
  cost: 0,
  channelFee: 0,
  actualIncome: 0,
  profit: 0,
  profitRate: 0,
  netProfitRate: 0,
})

// 对话框显示状态
const showRecordsDialog = ref(false)
const showSaveDialog = ref(false)

// 保存表单
const saveForm = reactive({
  name: '',
  tags: [] as string[],
  notes: '',
})

// 临时存储当前测算结果
let currentCalculationResult: any = null
let currentCalculationParams: any = null

// 对比图表
const comparisonChartRef = ref<HTMLElement>()
let comparisonChart: echarts.ECharts | null = null

// 计算单品毛利
const calculateSingleProfit = () => {
  singleResult.profit = singleForm.salePrice - singleForm.costPrice
  singleResult.profitRate = singleForm.salePrice > 0 ? (singleResult.profit / singleForm.salePrice) * 100 : 0
  singleResult.costRatio = singleForm.salePrice > 0 ? (singleForm.costPrice / singleForm.salePrice) * 100 : 0
}

// 计算套餐毛利
const calculateComboProfit = () => {
  const totalCost = comboForm.items.reduce((sum, item) => sum + item.unitCost * item.quantity, 0)
  const totalPrice = comboForm.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  
  const channelFee = comboForm.salePrice * (currentChannel.value.commissionRate / 100)
  const actualIncome = comboForm.salePrice - channelFee
  
  comboResult.totalCost = totalCost
  comboResult.channelFee = channelFee
  comboResult.actualIncome = actualIncome
  comboResult.profit = actualIncome - totalCost
  comboResult.profitRate = comboForm.salePrice > 0 ? (comboResult.profit / comboForm.salePrice) * 100 : 0
  comboResult.netProfitRate = actualIncome > 0 ? (comboResult.profit / actualIncome) * 100 : 0
}

// 计算盈亏平衡
const calculateBreakEven = () => {
  const monthlyFixedCost = breakEvenForm.fixedCosts.reduce((sum, cost) => {
    let monthlyAmount = cost.amount
    // @ts-ignore
    if (cost.period === 'daily') monthlyAmount *= 30
    // @ts-ignore
    if (cost.period === 'yearly') monthlyAmount /= 12
    return sum + monthlyAmount
  }, 0)

  const contributionMargin = breakEvenForm.salePricePerUnit - breakEvenForm.variableCostPerUnit
  
  if (contributionMargin > 0) {
    breakEvenResult.breakEvenUnits = Math.ceil(monthlyFixedCost / contributionMargin)
    breakEvenResult.breakEvenRevenue = breakEvenResult.breakEvenUnits * breakEvenForm.salePricePerUnit
    const actualSales = breakEvenResult.breakEvenUnits * 1.5
    breakEvenResult.safetyMarginRate = ((actualSales - breakEvenResult.breakEvenUnits) / actualSales) * 100
  } else {
    breakEvenResult.breakEvenUnits = 0
    breakEvenResult.breakEvenRevenue = 0
    breakEvenResult.safetyMarginRate = 0
  }
}

// 计算固定成本分摊
const calculateFixedCostAllocation = () => {
  const dailyFixedCost = fixedCostForm.costs.reduce((sum, cost) => {
    let dailyAmount = cost.amount
    // @ts-ignore
    if (cost.period === 'monthly') dailyAmount /= 30
    // @ts-ignore
    if (cost.period === 'yearly') dailyAmount /= 365
    return sum + dailyAmount
  }, 0)

  const monthlyFixedCost = dailyFixedCost * 30

  fixedCostResult.totalFixedCost = monthlyFixedCost
  fixedCostResult.costPerUnit = fixedCostForm.dailySalesVolume > 0 ? dailyFixedCost / fixedCostForm.dailySalesVolume : 0
  fixedCostResult.monthlyAllocation = monthlyFixedCost
}

// 计算抖音团购毛利
const calculateDouyinProfit = () => {
  const channelFee = douyinForm.salePrice * (douyinForm.commissionRate / 100)
  const actualIncome = douyinForm.salePrice - channelFee
  
  douyinResult.cost = douyinForm.cost
  douyinResult.channelFee = channelFee
  douyinResult.actualIncome = actualIncome
  douyinResult.profit = actualIncome - douyinForm.cost
  douyinResult.profitRate = douyinForm.salePrice > 0 ? (douyinResult.profit / douyinForm.salePrice) * 100 : 0
  douyinResult.netProfitRate = actualIncome > 0 ? (douyinResult.profit / actualIncome) * 100 : 0
}

// 抖音套餐选择处理
const onDouyinPackageSelect = (packageId: string) => {
  const pkg = douyinStore.getPackageById(packageId)
  if (pkg) {
    douyinForm.salePrice = pkg.salePrice
    douyinForm.cost = douyinStore.calculatePackageCost(packageId)
    douyinForm.channel = pkg.channel
    douyinForm.linkedProducts = [...pkg.linkedProducts]
    calculateDouyinProfit()
  }
}

// 监听单品测算变化
watch([() => singleForm.salePrice, () => singleForm.costPrice], () => {
  calculateSingleProfit()
}, { immediate: true })

// 监听套餐测算变化
watch([() => comboForm.items, () => comboForm.salePrice, () => currentChannel.value], () => {
  calculateComboProfit()
}, { deep: true, immediate: true })

// 监听盈亏平衡测算变化
watch(breakEvenForm, () => {
  calculateBreakEven()
}, { deep: true, immediate: true })

// 监听固定成本分摊变化
watch(fixedCostForm, () => {
  calculateFixedCostAllocation()
}, { deep: true, immediate: true })

// 监听抖音团购测算变化
watch([() => douyinForm.salePrice, () => douyinForm.cost, () => douyinForm.commissionRate], () => {
  calculateDouyinProfit()
}, { immediate: true })

// 监听对比方案变化，更新图表
watch(() => calculationsStore.comparisonSchemes, () => {
  if (calculationsStore.comparisonSchemes.length > 0) {
    nextTick(() => {
      updateComparisonChart()
    })
  }
}, { deep: true })

// 产品选择处理
const onProductSelect = (productId: string) => {
  const product = productStore.getProductById(productId)
  if (product) {
    singleForm.productName = product.name
    singleForm.costPrice = product.unitCost || 0
    singleForm.salePrice = (product.unitCost || 0) * 1.5
    calculateSingleProfit()
  }
}

// 反推售价
const calculateReversePrice = () => {
  const rate = singleForm.targetProfitRate / 100
  if (rate < 1) {
    singleForm.salePrice = Number((singleForm.costPrice / (1 - rate)).toFixed(2))
    calculateSingleProfit()
  }
}

// 添加套餐项
const addComboItem = () => {
  comboForm.items.push({
    productId: '',
    productName: '',
    quantity: 1,
    unitPrice: 0,
    unitCost: 0,
  })
}

// 移除套餐项
const removeComboItem = (index: number) => {
  comboForm.items.splice(index, 1)
}

// 套餐产品选择
const onComboProductSelect = (index: number, productId: string) => {
  const product = productStore.getProductById(productId)
  if (product) {
    comboForm.items[index].productName = product.name
    comboForm.items[index].unitCost = product.unitCost || 0
    comboForm.items[index].unitPrice = (product.unitCost || 0) * 1.5
  }
}

// 添加固定成本
const addFixedCost = () => {
  breakEvenForm.fixedCosts.push({ name: '', amount: 0, period: 'monthly' })
}

// 移除固定成本
const removeFixedCost = (index: number) => {
  breakEvenForm.fixedCosts.splice(index, 1)
}

// 添加固定成本分摊项
const addFixedCostAllocation = () => {
  fixedCostForm.costs.push({ name: '', amount: 0, period: 'monthly' })
}

// 移除固定成本分摊项
const removeFixedCostAllocation = (index: number) => {
  fixedCostForm.costs.splice(index, 1)
}

// 保存单品测算
const saveSingleCalculation = () => {
  if (!singleForm.productId) {
    ElMessage.warning('请先选择产品')
    return
  }
  
  currentCalculationParams = {
    productId: singleForm.productId,
    productName: singleForm.productName,
    salePrice: singleForm.salePrice,
    costPrice: singleForm.costPrice,
    quantity: 1,
  }
  
  currentCalculationResult = {
    revenue: singleForm.salePrice,
    cost: singleForm.costPrice,
    profit: singleResult.profit,
    profitRate: singleResult.profitRate,
    channelCommission: 0,
    actualRevenue: singleForm.salePrice,
    fixedCostAllocation: 0,
    breakEvenPoint: 0,
    breakEvenRevenue: 0,
    safetyMargin: 0,
  }
  
  saveForm.name = `${singleForm.productName} - 单品测算`
  saveForm.tags = ['单品测算']
  showSaveDialog.value = true
}

// 保存套餐测算
const saveComboCalculation = () => {
  if (comboForm.items.length === 0) {
    ElMessage.warning('请添加套餐内容')
    return
  }
  
  currentCalculationParams = {
    name: comboForm.name,
    items: [...comboForm.items],
    channel: { ...currentChannel.value },
    salePrice: comboForm.salePrice,
  }
  
  currentCalculationResult = {
    revenue: comboForm.salePrice,
    cost: comboResult.totalCost,
    profit: comboResult.profit,
    profitRate: comboResult.profitRate,
    channelCommission: comboResult.channelFee,
    actualRevenue: comboResult.actualIncome,
    fixedCostAllocation: 0,
    breakEvenPoint: 0,
    breakEvenRevenue: 0,
    safetyMargin: 0,
  }
  
  saveForm.name = comboForm.name || '未命名套餐'
  saveForm.tags = ['套餐测算']
  showSaveDialog.value = true
}

// 保存盈亏平衡测算
const saveBreakEvenCalculation = () => {
  currentCalculationParams = {
    fixedCosts: [...breakEvenForm.fixedCosts],
    variableCostPerUnit: breakEvenForm.variableCostPerUnit,
    salePricePerUnit: breakEvenForm.salePricePerUnit,
    targetPeriod: breakEvenForm.period,
  }
  
  currentCalculationResult = {
    revenue: 0,
    cost: 0,
    profit: 0,
    profitRate: 0,
    channelCommission: 0,
    actualRevenue: 0,
    fixedCostAllocation: 0,
    breakEvenPoint: breakEvenResult.breakEvenUnits,
    breakEvenRevenue: breakEvenResult.breakEvenRevenue,
    safetyMargin: breakEvenResult.safetyMarginRate,
  }
  
  saveForm.name = '盈亏平衡测算'
  saveForm.tags = ['盈亏平衡']
  showSaveDialog.value = true
}

// 保存固定成本分摊测算
const saveFixedCostCalculation = () => {
  currentCalculationParams = {
    fixedCosts: [...fixedCostForm.costs],
    dailySalesVolume: fixedCostForm.dailySalesVolume,
    targetPeriod: fixedCostForm.period,
  }
  
  currentCalculationResult = {
    revenue: 0,
    cost: fixedCostResult.totalFixedCost,
    profit: 0,
    profitRate: 0,
    channelCommission: 0,
    actualRevenue: 0,
    fixedCostAllocation: fixedCostResult.costPerUnit,
    breakEvenPoint: 0,
    breakEvenRevenue: 0,
    safetyMargin: 0,
  }
  
  saveForm.name = '固定成本分摊测算'
  saveForm.tags = ['固定成本']
  showSaveDialog.value = true
}

// 保存抖音团购测算
const saveDouyinCalculation = () => {
  if (!douyinForm.packageId) {
    ElMessage.warning('请先选择抖音套餐')
    return
  }
  
  const pkg = douyinStore.getPackageById(douyinForm.packageId)
  
  currentCalculationParams = {
    packageId: douyinForm.packageId,
    packageName: pkg?.name || '',
    salePrice: douyinForm.salePrice,
    cost: douyinForm.cost,
    commissionRate: douyinForm.commissionRate,
    channel: douyinForm.channel,
    linkedProducts: [...douyinForm.linkedProducts],
  }
  
  currentCalculationResult = {
    revenue: douyinForm.salePrice,
    cost: douyinForm.cost,
    profit: douyinResult.profit,
    profitRate: douyinResult.profitRate,
    channelCommission: douyinResult.channelFee,
    actualRevenue: douyinResult.actualIncome,
    fixedCostAllocation: 0,
    breakEvenPoint: 0,
    breakEvenRevenue: 0,
    safetyMargin: 0,
  }
  
  saveForm.name = `${pkg?.name || '抖音套餐'} - 团购测算`
  saveForm.tags = ['抖音团购']
  showSaveDialog.value = true
}

// 确认保存
const confirmSave = async () => {
  if (!saveForm.name) {
    ElMessage.warning('请输入测算名称')
    return
  }
  
  try {
    await calculationsStore.addRecord({
      name: saveForm.name,
      type: calculationType.value,
      params: currentCalculationParams,
      result: currentCalculationResult,
      notes: saveForm.notes,
      tags: saveForm.tags,
      isFavorite: false,
    })
    
    ElMessage.success('测算记录已保存')
    showSaveDialog.value = false
    
    saveForm.name = ''
    saveForm.tags = []
    saveForm.notes = ''
  } catch (error) {
    console.error('保存失败:', error)
    ElMessage.error('保存失败')
  }
}

// 加载测算记录
const loadRecord = (record: CalculationRecord) => {
  calculationType.value = record.type
  
  switch (record.type) {
    case 'single':
      const singleParams = record.params as any
      singleForm.productId = singleParams.productId
      singleForm.productName = singleParams.productName
      singleForm.salePrice = singleParams.salePrice
      singleForm.costPrice = singleParams.costPrice
      calculateSingleProfit()
      break
    case 'combo':
      const comboParams = record.params as any
      comboForm.name = comboParams.name
      comboForm.items = [...comboParams.items]
      comboForm.channel = comboParams.channel.type
      comboForm.salePrice = comboParams.salePrice
      calculateComboProfit()
      break
    case 'break_even':
      const breakEvenParams = record.params as any
      breakEvenForm.fixedCosts = [...breakEvenParams.fixedCosts]
      breakEvenForm.variableCostPerUnit = breakEvenParams.variableCostPerUnit
      breakEvenForm.salePricePerUnit = breakEvenParams.salePricePerUnit
      breakEvenForm.period = breakEvenParams.targetPeriod
      calculateBreakEven()
      break
    case 'fixed_cost':
      const fixedCostParams = record.params as any
      fixedCostForm.costs = [...fixedCostParams.fixedCosts]
      fixedCostForm.dailySalesVolume = fixedCostParams.dailySalesVolume
      fixedCostForm.period = fixedCostParams.targetPeriod
      calculateFixedCostAllocation()
      break
    case 'douyin':
      const douyinParams = record.params as any
      douyinForm.packageId = douyinParams.packageId
      douyinForm.salePrice = douyinParams.salePrice
      douyinForm.cost = douyinParams.cost
      douyinForm.commissionRate = douyinParams.commissionRate
      douyinForm.channel = douyinParams.channel
      douyinForm.linkedProducts = [...(douyinParams.linkedProducts || [])]
      calculateDouyinProfit()
      break
  }

  showRecordsDialog.value = false
  ElMessage.success('测算记录已加载')
}

// 删除测算记录
const deleteRecord = async (id: string) => {
  try {
    await ElMessageBox.confirm('确定要删除这条测算记录吗？', '提示', {
      type: 'warning',
    })
    calculationsStore.deleteRecord(id)
    ElMessage.success('删除成功')
  } catch {
    // 用户取消
  }
}

// 添加到对比
const addToComparison = () => {
  let record: CalculationRecord
  
  switch (calculationType.value) {
    case 'single':
      record = {
        id: `temp_${Date.now()}`,
        name: `${singleForm.productName} - 单品`,
        type: 'single',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        params: { ...singleForm },
        result: {
          revenue: singleForm.salePrice,
          cost: singleForm.costPrice,
          profit: singleResult.profit,
          profitRate: singleResult.profitRate,
          channelCommission: 0,
          actualRevenue: singleForm.salePrice,
          fixedCostAllocation: 0,
          breakEvenPoint: 0,
          breakEvenRevenue: 0,
          safetyMargin: 0,
        },
        isFavorite: false,
      }
      break
    case 'combo':
      record = {
        id: `temp_${Date.now()}`,
        name: comboForm.name || '未命名套餐',
        type: 'combo',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        params: { ...comboForm },
        result: {
          revenue: comboForm.salePrice,
          cost: comboResult.totalCost,
          profit: comboResult.profit,
          profitRate: comboResult.profitRate,
          channelCommission: comboResult.channelFee,
          actualRevenue: comboResult.actualIncome,
          fixedCostAllocation: 0,
          breakEvenPoint: 0,
          breakEvenRevenue: 0,
          safetyMargin: 0,
        },
        isFavorite: false,
      }
      break
    default:
      ElMessage.warning('当前测算类型暂不支持对比')
      return
  }
  
  calculationsStore.addComparisonScheme({
    name: record.name,
    description: `${getTypeLabel(record.type)} - ${formatTime(record.createdAt)}`,
    record,
  })
  
  ElMessage.success('已添加到对比')
}

// 从对比中移除
const removeFromComparison = (id: string) => {
  calculationsStore.removeComparisonScheme(id)
}

// 清空对比
const clearComparison = () => {
  calculationsStore.clearComparisonSchemes()
  if (comparisonChart) {
    comparisonChart.dispose()
    comparisonChart = null
  }
}

// 更新对比图表
const updateComparisonChart = () => {
  if (!comparisonChartRef.value) return
  
  if (!comparisonChart) {
    comparisonChart = echarts.init(comparisonChartRef.value)
  }
  
  const schemes = calculationsStore.comparisonSchemes
  const names = schemes.map(s => s.name)
  const profits = schemes.map(s => s.record.result.profit)
  const profitRates = schemes.map(s => s.record.result.profitRate)
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
    },
    legend: {
      data: ['毛利额', '毛利率'],
      top: 10,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: 60,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: names,
      axisLabel: {
        rotate: 30,
        interval: 0,
      },
    },
    yAxis: [
      {
        type: 'value',
        name: '毛利额',
        axisLabel: { formatter: '¥{value}' },
      },
      {
        type: 'value',
        name: '毛利率',
        axisLabel: { formatter: '{value}%' },
      },
    ],
    series: [
      {
        name: '毛利额',
        type: 'bar',
        data: profits,
        itemStyle: { 
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#667eea' },
            { offset: 1, color: '#764ba2' },
          ]),
          borderRadius: [4, 4, 0, 0],
        },
      },
      {
        name: '毛利率',
        type: 'line',
        yAxisIndex: 1,
        data: profitRates,
        itemStyle: { color: '#10b981' },
        lineStyle: { width: 3 },
        symbol: 'circle',
        symbolSize: 8,
      },
    ],
  }
  
  comparisonChart.setOption(option)
}

// 导出Excel
const exportToExcel = () => {
  const records = calculationsStore.sortedRecords
  if (records.length === 0) {
    ElMessage.warning('没有可导出的测算记录')
    return
  }
  
  const data = records.map(r => ({
    '测算名称': r.name,
    '测算类型': getTypeLabel(r.type),
    '收入': r.result.revenue,
    '成本': r.result.cost,
    '毛利': r.result.profit,
    '毛利率(%)': r.result.profitRate.toFixed(2),
    '渠道扣费': r.result.channelCommission,
    '实际收入': r.result.actualRevenue,
    '创建时间': formatTime(r.createdAt),
    '备注': r.notes || '',
  }))
  
  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '测算记录')
  
  const now = new Date().toISOString().split('T')[0]
  XLSX.writeFile(wb, `测算记录_${now}.xlsx`)
  
  ElMessage.success('导出成功')
}

// 工具函数
const getProfitClass = (profit: number) => {
  if (profit > 0) return 'text-success'
  if (profit < 0) return 'text-danger'
  return 'text-warning'
}

const getProfitCardClass = (profit: number) => {
  if (profit > 0) return 'success'
  if (profit < 0) return 'danger'
  return 'warning'
}

const getProfitRateClass = (rate: number) => {
  if (rate >= 50) return 'text-success'
  if (rate >= 30) return 'text-primary'
  if (rate >= 10) return 'text-warning'
  return 'text-danger'
}

const getProfitRateCardClass = (rate: number) => {
  if (rate >= 50) return 'success'
  if (rate >= 30) return 'primary'
  if (rate >= 10) return 'warning'
  return 'danger'
}

const getSafetyMarginClass = (rate: number) => {
  if (rate >= 30) return 'text-success'
  if (rate >= 10) return 'text-warning'
  return 'text-danger'
}

const getSafetyMarginCardClass = (rate: number) => {
  if (rate >= 30) return 'success'
  if (rate >= 10) return 'warning'
  return 'danger'
}

const getTypeTagType = (type: CalculationType) => {
  const map: Record<CalculationType, any> = {
    single: 'primary',
    combo: 'success',
    break_even: 'warning',
    fixed_cost: 'info',
  }
  return map[type]
}

const getTypeLabel = (type: CalculationType) => {
  const map: Record<CalculationType, string> = {
    single: '单品测算',
    combo: '套餐测算',
    break_even: '盈亏平衡',
    fixed_cost: '固定成本',
  }
  return map[type]
}

const formatTime = (timestamp: number) => {
  return new Date(timestamp).toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 初始化
onMounted(() => {
  if (comboForm.items.length === 0) {
    addComboItem()
  }
  
  window.addEventListener('resize', () => {
    comparisonChart?.resize()
  })
})
</script>

<style scoped>
.calculator-view {
  padding: 24px;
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

.header-actions {
  display: flex;
  gap: 8px;
}

/* 测算类型选择器 */
.type-selector-card {
  margin-bottom: 24px;
}

.type-selector {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16px;
}

.type-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  border-radius: 16px;
  border: 2px solid #e2e8f0;
  cursor: pointer;
  transition: all 0.3s ease;
  background: white;
  min-height: 100px;
}

.type-option:hover {
  border-color: #cbd5e1;
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.type-option.active {
  border-color: #667eea;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%);
}

.type-info {
  text-align: center;
}

.type-name {
  font-weight: 600;
  color: #1e293b;
  font-size: 14px;
  margin-bottom: 4px;
}

.type-desc {
  font-size: 12px;
  color: #64748b;
}

/* 测算卡片 */
.calculation-card {
  margin-bottom: 24px;
}

.calculation-form {
  padding: 8px 0;
}

/* 输入框样式 */
.input-with-prefix,
.input-with-suffix {
  display: flex;
  align-items: center;
  width: 100%;
}

.input-with-prefix .input-prefix,
.input-with-suffix .input-suffix {
  padding: 0 12px;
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

.input-with-suffix .input-suffix {
  border-left: none;
  border-right: 1px solid #e2e8f0;
  border-radius: 0 8px 8px 0;
}

.input-with-prefix :deep(.el-input-number) .el-input__inner {
  border-radius: 0 8px 8px 0;
}

.input-with-prefix.disabled .input-prefix {
  background: #f1f5f9;
  color: #94a3b8;
}

.input-with-prefix.small .input-prefix {
  height: 28px;
  padding: 0 8px;
  font-size: 12px;
}

.product-select,
.price-input,
.channel-select,
.rate-input,
.volume-input {
  width: 100%;
}

.product-select-small {
  width: 200px;
}

.quantity-input {
  width: 100px;
}

.price-input-small {
  width: 110px;
}

.price-input-small :deep(.el-input__inner) {
  border-radius: 0 8px 8px 0;
}

.name-input,
.package-select,
.channel-input {
  width: 100%;
}

/* 产品选项 */
.product-option,
.package-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.product-cost,
.package-price {
  color: #64748b;
  font-size: 13px;
  font-weight: 500;
}

/* 滑块区域 */
.slider-section {
  display: flex;
  align-items: center;
  gap: 16px;
}

.slider-section :deep(.el-slider) {
  flex: 1;
  min-width: 150px;
}

.slider-section :deep(.el-slider__runway) {
  height: 8px;
}

.slider-section :deep(.el-slider__bar) {
  height: 8px;
}

.slider-section :deep(.el-slider__button) {
  width: 18px;
  height: 18px;
}

.slider-section .rate-input {
  width: 60px;
  flex-shrink: 0;
}

.slider-section .rate-input :deep(.el-input__wrapper) {
  padding: 0 8px;
}

.slider-section .rate-unit {
  color: var(--slate-500);
  font-size: 14px;
  margin-left: -8px;
  margin-right: 4px;
}

.reverse-btn {
  white-space: nowrap;
}

/* 套餐项 */
.combo-items-section,
.cost-items-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.combo-item-row,
.cost-item-row {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 12px;
  background: #f8fafc;
  border-radius: 10px;
}

.cost-name-input {
  width: 140px;
}

.cost-amount-input {
  width: 130px;
}

.cost-amount-input :deep(.el-input__inner) {
  border-radius: 0 8px 8px 0;
}

.period-select {
  width: 90px;
}

.delete-btn {
  flex-shrink: 0;
}

.add-btn {
  align-self: flex-start;
}

/* 周期选择 */
.period-radio {
  display: flex;
}

/* 关联产品区域 */
.linked-products-section {
  margin: 24px 0;
  padding: 20px;
  background: #f8fafc;
  border-radius: 12px;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 16px;
}

.products-table {
  background: white;
  border-radius: 8px;
}

.price-tag {
  font-weight: 500;
  color: #64748b;
}

.price-tag.highlight {
  color: #667eea;
  font-weight: 600;
}

/* 结果区域 */
.result-section {
  margin-top: 24px;
  padding: 24px;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border-radius: 16px;
}

.result-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #1e293b;
  font-size: 16px;
  margin-bottom: 20px;
}

.result-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: white;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  transition: all 0.3s ease;
}

.result-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.result-card.success {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  border-color: transparent;
}

.result-card.danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  border-color: transparent;
}

.result-card.warning {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  border-color: transparent;
}

.result-card.primary {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: white;
  border-color: transparent;
}

.result-card.info {
  background: linear-gradient(135deg, #64748b 0%, #475569 100%);
  color: white;
  border-color: transparent;
}

.result-card.highlight {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-color: transparent;
}

.result-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}

.result-content {
  flex: 1;
}

.result-label {
  font-size: 13px;
  opacity: 0.9;
  margin-bottom: 4px;
}

.result-value {
  font-size: 20px;
  font-weight: 700;
}

.mt-4 {
  margin-top: 16px;
}

/* 对比卡片 */
.comparison-card {
  margin-bottom: 24px;
}

.comparison-table {
  margin-bottom: 20px;
}

.profit-value,
.profit-rate-value,
.revenue-value {
  font-weight: 600;
}

.comparison-chart {
  background: white;
  border-radius: 12px;
  padding: 16px;
}

/* 快捷操作卡片 */
.quick-actions-card {
  margin-bottom: 24px;
}

.quick-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.action-btn {
  height: auto;
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 12px;
}

.action-btn.secondary {
  background: #f1f5f9;
  border-color: #e2e8f0;
  color: #475569;
}

.action-btn.secondary:hover {
  background: #e2e8f0;
  border-color: #cbd5e1;
}

.btn-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
}

.btn-title {
  font-weight: 600;
  font-size: 14px;
}

.btn-desc {
  font-size: 12px;
  opacity: 0.8;
  margin-top: 2px;
}

/* 记录卡片 */
.records-card {
  margin-bottom: 24px;
}

.count-tag {
  font-weight: 500;
}

.custom-empty {
  padding: 40px 0;
}

.empty-icon {
  font-size: 48px;
  color: #cbd5e1;
}

/* 时间线 */
.records-timeline {
  padding-left: 8px;
}

.record-timeline-item {
  padding-bottom: 8px;
}

.record-card {
  padding: 16px;
  background: #f8fafc;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.record-name {
  font-weight: 600;
  color: #1e293b;
  font-size: 14px;
}

.favorite-icon {
  color: #f59e0b;
  font-size: 16px;
}

.record-stats {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-label {
  font-size: 12px;
  color: #64748b;
}

.stat-value {
  font-weight: 600;
  font-size: 14px;
}

.record-actions {
  display: flex;
  gap: 8px;
}

.view-more-btn {
  width: 100%;
  margin-top: 8px;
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

/* 对话框 */
.records-dialog :deep(.el-dialog__body) {
  padding: 20px;
}

.records-table {
  border-radius: 8px;
  overflow: hidden;
}

.save-form {
  padding: 8px 0;
}

.tag-select {
  width: 100%;
}

/* 响应式 - 平板 */
@media (max-width: 1200px) {
  .type-selector {
    grid-template-columns: repeat(3, 1fr);
  }

  .calculator-view {
    padding: 20px;
  }

  .calculation-card :deep(.el-col-16),
  .calculation-card :deep(.el-col-8) {
    width: 100%;
    max-width: 100%;
    flex: 0 0 100%;
  }
}

/* 桌面端默认隐藏移动端内容 */
.mobile-only {
  display: none !important;
}

.desktop-only {
  display: block !important;
}

/* 响应式 - 手机 */
@media (max-width: 768px) {
  .calculator-view {
    padding: 12px;
  }

  /* 测算类型选择器 */
  .type-selector {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }

  .type-option {
    padding: 16px 10px;
    min-height: 80px;
  }

  .type-name {
    font-size: 13px;
  }

  .type-desc {
    font-size: 11px;
  }

  /* 卡片头部 */
  .card-header {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }

  .header-actions {
    width: 100%;
    justify-content: stretch;
  }

  .header-actions .el-button {
    flex: 1;
  }

  .header-icon {
    width: 32px;
    height: 32px;
  }

  /* 表单布局 */
  .calculation-form :deep(.el-form-item__label) {
    font-size: 13px;
    padding-bottom: 4px;
  }

  .calculation-form :deep(.el-row) {
    flex-direction: column;
  }

  .calculation-form :deep(.el-col-12) {
    width: 100%;
    max-width: 100%;
    flex: 0 0 100%;
    padding: 0 !important;
  }

  /* 输入框 */
  .product-select,
  .price-input,
  .channel-select,
  .rate-input,
  .volume-input,
  .name-input,
  .package-select {
    width: 100%;
  }

  .input-with-prefix .input-prefix,
  .input-with-suffix .input-suffix {
    padding: 0 10px;
    height: 36px;
    font-size: 13px;
  }

  /* 滑块区域 */
  .slider-section {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }

  .slider-section :deep(.el-slider) {
    width: 100%;
  }

  .slider-section .rate-input {
    width: 100%;
  }

  .slider-section .rate-unit {
    display: none;
  }

  .reverse-btn {
    width: 100%;
  }

  /* 套餐项 */
  .combo-item-row,
  .cost-item-row {
    flex-wrap: wrap;
    gap: 8px;
    padding: 10px;
  }

  .product-select-small,
  .quantity-input,
  .price-input-small,
  .cost-name-input,
  .cost-amount-input,
  .period-select {
    width: 100%;
  }

  .delete-btn {
    align-self: flex-end;
  }

  .add-btn {
    width: 100%;
  }

  /* 结果区域 */
  .result-section {
    padding: 16px;
    margin-top: 16px;
  }

  .result-header {
    font-size: 14px;
    margin-bottom: 12px;
  }

  .result-card {
    padding: 16px 12px;
    gap: 8px;
    margin-bottom: 8px;
    flex-direction: column;
    text-align: center;
    min-height: 80px;
  }

  .result-icon {
    width: 32px;
    height: 32px;
    font-size: 14px;
  }

  .result-label {
    font-size: 12px;
    margin-bottom: 2px;
  }

  .result-value {
    font-size: 18px;
  }

  .mt-4 {
    margin-top: 0;
  }

  /* 关联产品区域 */
  .linked-products-section {
    margin: 16px 0;
    padding: 12px;
  }

  .products-table {
    font-size: 12px;
  }

  /* 快捷操作卡片 */
  .quick-actions {
    gap: 10px;
  }

  .action-btn {
    padding: 14px;
  }

  /* 记录卡片 */
  .records-card {
    margin-top: 16px;
  }

  .record-card {
    padding: 12px;
  }

  .record-stats {
    gap: 12px;
  }

  .stat-value {
    font-size: 13px;
  }

  /* 对比卡片 */
  .comparison-card :deep(.el-table) {
    font-size: 12px;
  }

  .comparison-chart {
    padding: 12px;
  }

  /* 移动端显示控制 */
  .desktop-only {
    display: none !important;
  }

  .mobile-only {
    display: block !important;
  }

  /* 主布局移动端优化 */
  .calculator-view > .el-row {
    flex-direction: column;
  }

  .calculator-view > .el-row > .el-col {
    width: 100% !important;
    max-width: 100% !important;
    flex: 0 0 100% !important;
    padding: 0 !important;
    margin-bottom: 16px;
  }

  .calculator-view > .el-row > .el-col:last-child {
    margin-bottom: 0;
  }

  /* 移动端关联产品卡片 */
  .mobile-product-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .mobile-linked-product-card {
    background: var(--slate-50);
    border-radius: var(--radius-md);
    padding: 12px;
    border: 1px solid var(--slate-200);
  }

  .mobile-linked-product-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--slate-800);
    margin-bottom: 8px;
    word-break: break-all;
  }

  .mobile-linked-product-info {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  .mobile-linked-product-info .mobile-info-item {
    flex: 1;
    min-width: 80px;
  }

  .mobile-linked-product-info .mobile-info-label {
    font-size: 11px;
    color: var(--slate-400);
  }

  .mobile-linked-product-info .mobile-info-value {
    font-size: 13px;
    color: var(--slate-700);
    font-weight: 500;
  }

  /* 移动端方案对比卡片 */
  .mobile-comparison-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .mobile-comparison-card {
    background: white;
    border-radius: var(--radius-md);
    padding: 14px;
    border: 1px solid var(--slate-200);
    box-shadow: var(--shadow-sm);
  }

  .mobile-comparison-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--slate-100);
  }

  .mobile-comparison-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--slate-800);
    word-break: break-all;
    flex: 1;
    margin-right: 8px;
  }

  .mobile-comparison-body {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  .mobile-comparison-item {
    flex: 1;
    min-width: 80px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .mobile-comparison-label {
    font-size: 11px;
    color: var(--slate-400);
  }

  .mobile-comparison-value {
    font-size: 14px;
    font-weight: 600;
  }

  /* 移动端记录卡片 */
  .mobile-record-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .mobile-record-card {
    background: white;
    border-radius: var(--radius-md);
    padding: 14px;
    border: 1px solid var(--slate-200);
    box-shadow: var(--shadow-sm);
  }

  .mobile-record-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--slate-100);
  }

  .mobile-record-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--slate-800);
    word-break: break-all;
    flex: 1;
    margin-right: 8px;
  }

  .mobile-record-body {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 12px;
  }

  .mobile-record-item {
    flex: 1;
    min-width: 80px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .mobile-record-label {
    font-size: 11px;
    color: var(--slate-400);
  }

  .mobile-record-value {
    font-size: 13px;
    font-weight: 500;
  }

  .mobile-record-footer {
    display: flex;
    gap: 8px;
    padding-top: 10px;
    border-top: 1px solid var(--slate-100);
  }

  .mobile-record-footer .el-button {
    flex: 1;
    padding: 6px 10px;
    font-size: 12px;
  }

  /* 对话框 */
  .records-dialog :deep(.el-dialog),
  .save-dialog :deep(.el-dialog) {
    width: 95% !important;
    margin: 10px auto;
  }

  .records-dialog :deep(.el-dialog__body),
  .save-dialog :deep(.el-dialog__body) {
    padding: 16px;
    max-height: 70vh;
    overflow-y: auto;
  }

  .save-form {
    padding: 0;
  }
}

/* 响应式 - 小屏手机 */
@media (max-width: 480px) {
  .calculator-view {
    padding: 8px;
  }

  .type-selector {
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
  }

  .type-option {
    padding: 14px 8px;
    border-radius: 12px;
    min-height: 70px;
  }

  .type-name {
    font-size: 12px;
  }

  .type-desc {
    font-size: 10px;
  }

  .calculation-form :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  .result-card {
    padding: 10px;
  }

  .result-icon {
    width: 32px;
    height: 32px;
    font-size: 14px;
  }

  .result-value {
    font-size: 15px;
  }

  .record-card {
    padding: 10px;
  }

  .record-name {
    font-size: 13px;
  }
}

/* 横屏模式优化 */
@media (max-height: 500px) and (orientation: landscape) {
  .calculator-view {
    padding: 12px;
  }

  .type-selector {
    grid-template-columns: repeat(5, 1fr);
    gap: 8px;
  }

  .type-option {
    padding: 10px 6px;
  }

  .type-icon {
    width: 36px;
    height: 36px;
    margin-bottom: 6px;
  }

  .result-section :deep(.el-row) {
    flex-direction: row;
  }

  .result-section :deep(.el-col-8),
  .result-section :deep(.el-col-6) {
    width: 50%;
    max-width: 50%;
    flex: 0 0 50%;
  }
}
</style>
