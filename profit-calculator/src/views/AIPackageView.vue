<template>
  <div class="ai-package-view">
    <div class="page-header-simple">
      <div class="header-left">
        <el-button
          type="info"
          :icon="Clock"
          @click="showHistoryDrawer = true"
          size="small"
        >
          历史记录
          <el-badge v-if="historyList.length > 0" :value="historyList.length" class="history-badge" />
        </el-button>
      </div>
      <el-tag v-if="serviceStatus?.isConfigured" type="success" size="small">AI服务正常</el-tag>
      <el-tag v-else type="warning" size="small">AI服务未配置</el-tag>
    </div>

    <el-row :gutter="20" class="content-row">
      <!-- 左侧：约束条件配置 -->
      <el-col :xs="24" :sm="24" :md="8" class="left-panel">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <el-icon><Setting /></el-icon>
              <span>搭配条件</span>
            </div>
          </template>

          <el-form :model="constraints" label-position="top" class="constraints-form">
            <el-form-item label="套餐人数">
              <el-radio-group v-model="constraints.servings" size="large">
                <el-radio-button
                  v-for="option in servingsOptions"
                  :key="option.value"
                  :label="option.value"
                >
                  {{ option.label }}
                </el-radio-button>
              </el-radio-group>
            </el-form-item>

            <el-form-item label="最低毛利率">
              <div style="width: 100%;">
                <el-row :gutter="10" align="middle">
                  <el-col :span="18">
                    <el-slider
                      v-model="constraints.minProfitRate"
                      :min="10"
                      :max="100"
                      :step="5"
                      show-stops
                    />
                  </el-col>
                  <el-col :span="6" style="text-align: right;">
                    <span style="font-weight: 600; color: #409EFF;">{{ constraints.minProfitRate }}%</span>
                  </el-col>
                </el-row>
              </div>
            </el-form-item>

            <el-form-item label="AI提示词">
              <el-input
                v-model="constraints.userPrompt"
                type="textarea"
                :rows="5"
                placeholder="请输入您想要的套餐描述，例如：&#10;帮我生成一个适合学生党的超值午餐套餐，要包含汉堡和饮料&#10;或者：设计一个适合情侣约会的浪漫双人餐，要有甜品"
                maxlength="500"
                show-word-limit
              />
            </el-form-item>

            <!-- AI高级配置 -->
            <el-collapse v-model="aiConfigExpanded" class="ai-config-collapse">
              <el-collapse-item title="AI高级配置" name="aiConfig">
                <template #title>
                  <div class="collapse-title">
                    <el-icon><Setting /></el-icon>
                    <span>AI高级配置</span>
                    <el-tag v-if="hasCustomAIConfig" type="success" size="small" class="config-tag">已自定义</el-tag>
                  </div>
                </template>

                <div class="ai-config-content">
                  <!-- 创意程度 -->
                  <el-form-item label="创意程度">
                    <div class="slider-with-labels">
                      <span class="slider-label">保守</span>
                      <el-slider
                        v-model="constraints.aiConfig!.creativity"
                        :min="1"
                        :max="10"
                        :step="1"
                        show-stops
                        class="creativity-slider"
                      />
                      <span class="slider-label">激进</span>
                      <el-tag type="primary" size="small" class="slider-value">{{ constraints.aiConfig!.creativity }}</el-tag>
                    </div>
                    <div class="config-hint">{{ getCreativityHint(constraints.aiConfig!.creativity) }}</div>
                  </el-form-item>

                  <!-- 定价策略 -->
                  <el-form-item label="定价策略">
                    <el-radio-group v-model="constraints.aiConfig!.priceStrategy" size="small">
                      <el-radio-button
                        v-for="option in aiConfigOptions.priceStrategies"
                        :key="option.value"
                        :label="option.value"
                      >
                        {{ option.label }}
                      </el-radio-button>
                    </el-radio-group>
                    <div class="config-hint">
                      {{ aiConfigOptions.priceStrategies.find(o => o.value === constraints.aiConfig!.priceStrategy)?.description }}
                    </div>
                  </el-form-item>

                  <!-- 优化目标 -->
                  <el-form-item label="优化目标">
                    <el-radio-group v-model="constraints.aiConfig!.focusOn" size="small">
                      <el-radio-button
                        v-for="option in aiConfigOptions.focusOptions"
                        :key="option.value"
                        :label="option.value"
                      >
                        {{ option.label }}
                      </el-radio-button>
                    </el-radio-group>
                    <div class="config-hint">
                      {{ aiConfigOptions.focusOptions.find(o => o.value === constraints.aiConfig!.focusOn)?.description }}
                    </div>
                  </el-form-item>

                  <!-- 套餐风格 -->
                  <el-form-item label="套餐风格">
                    <el-radio-group v-model="constraints.aiConfig!.stylePreference" size="small">
                      <el-radio-button
                        v-for="option in aiConfigOptions.stylePreferences"
                        :key="option.value"
                        :label="option.value"
                      >
                        {{ option.label }}
                      </el-radio-button>
                    </el-radio-group>
                    <div class="config-hint">
                      {{ aiConfigOptions.stylePreferences.find(o => o.value === constraints.aiConfig!.stylePreference)?.description }}
                    </div>
                  </el-form-item>

                  <!-- 目标客群 -->
                  <el-form-item label="目标客群">
                    <el-radio-group v-model="constraints.aiConfig!.targetAudience" size="small">
                      <el-radio-button
                        v-for="option in aiConfigOptions.targetAudiences"
                        :key="option.value"
                        :label="option.value"
                      >
                        {{ option.label }}
                      </el-radio-button>
                    </el-radio-group>
                    <div class="config-hint">
                      {{ aiConfigOptions.targetAudiences.find(o => o.value === constraints.aiConfig!.targetAudience)?.description }}
                    </div>
                  </el-form-item>

                  <!-- 时段设置 -->
                  <el-form-item label="时段设置">
                    <el-switch
                      v-model="constraints.aiConfig!.considerTimeSlot"
                      active-text="考虑时段因素"
                      inactive-text="不限制时段"
                    />
                  </el-form-item>

                  <el-form-item v-if="constraints.aiConfig!.considerTimeSlot" label="目标时段">
                    <el-radio-group v-model="constraints.aiConfig!.targetTimeSlot" size="small">
                      <el-radio-button
                        v-for="option in aiConfigOptions.timeSlots"
                        :key="option.value"
                        :label="option.value"
                      >
                        {{ option.label }}
                      </el-radio-button>
                    </el-radio-group>
                  </el-form-item>

                  <!-- 深度分析 -->
                  <el-form-item label="深度分析">
                    <el-switch
                      v-model="constraints.aiConfig!.deepAnalysis"
                      active-text="启用"
                      inactive-text="关闭"
                    />
                    <div class="config-hint">启用后AI会进行更深入的数据分析和搭配推理</div>
                  </el-form-item>

                  <!-- 学习深度 -->
                  <el-form-item label="学习案例数">
                    <el-slider
                      v-model="constraints.aiConfig!.learningDepth"
                      :min="5"
                      :max="20"
                      :step="1"
                      show-stops
                    />
                    <div class="config-hint">AI学习的历史成功案例数量：{{ constraints.aiConfig!.learningDepth }}个</div>
                  </el-form-item>

                  <!-- 重置按钮 -->
                  <el-form-item>
                    <el-button type="info" size="small" @click="resetAIConfig">
                      <el-icon><RefreshRight /></el-icon>
                      恢复默认配置
                    </el-button>
                  </el-form-item>
                </div>
              </el-collapse-item>
            </el-collapse>

            <el-divider />

            <el-button
              type="primary"
              :loading="loading"
              :disabled="!serviceStatus?.isConfigured"
              @click="generatePackageWithStream"
              size="large"
              style="width: 100%"
            >
              <el-icon class="mr-1"><StarFilled /></el-icon>
              {{ loading ? stepMessage || 'AI思考中...' : '生成套餐方案' }}
            </el-button>

            <el-alert
              v-if="!serviceStatus?.isConfigured"
              title="AI服务未配置"
              description="请配置DeepSeek API KEY后使用"
              type="warning"
              :closable="false"
              class="mt-3"
            />
          </el-form>
        </el-card>

      </el-col>

      <!-- 右侧：结果展示 -->
      <el-col :xs="24" :sm="24" :md="16" class="right-panel">
        <!-- 加载状态 -->
        <el-card v-if="loading" shadow="hover" class="loading-card">
          <div class="loading-content">
            <!-- 执行过程可视化 -->
            <div class="process-visual">
              <div class="process-icon">
                <span class="step-icon">{{ stepConfig[currentStep]?.icon || '🤖' }}</span>
              </div>
              <div class="process-info">
                <h3 class="process-title">{{ stepMessage || 'AI正在思考...' }}</h3>
                <el-progress 
                  :percentage="stepProgress" 
                  :stroke-width="12"
                  :show-text="true"
                  :format="(p: number) => p + '%'"
                  striped
                  striped-flow
                />
              </div>
            </div>
            
            <!-- 步骤列表 -->
            <div class="steps-list">
              <div 
                v-for="(config, key) in visibleSteps" 
                :key="key"
                class="step-item"
                :class="{ 
                  'active': currentStep === key,
                  'done': stepProgress > config.progress 
                }"
              >
                <span class="step-icon-small">{{ config.icon }}</span>
                <span class="step-label">{{ config.label }}</span>
              </div>
            </div>
            
            <el-skeleton :rows="4" animated class="mt-4" />
          </div>
        </el-card>

        <!-- 错误提示 -->
        <el-alert
          v-else-if="error"
          :title="error"
          type="error"
          show-icon
          closable
          @close="error = null"
          class="error-alert"
        >
          <template #default>
            <p v-if="error.includes('限流')">请等待60秒后重试</p>
            <p v-else-if="error.includes('API KEY')">请联系管理员配置API KEY</p>
          </template>
        </el-alert>

        <!-- 结果展示 -->
        <el-card v-else-if="result" shadow="hover" class="result-card">
          <template #header>
            <div class="result-header">
              <div class="package-title">
                <el-icon class="magic-icon"><StarFilled /></el-icon>
                <span class="package-name">{{ result.packageName }}</span>
              </div>
              <el-tag type="success" size="large" effect="dark">
                毛利率 {{ Number(result.profitRate).toFixed(2) }}%
              </el-tag>
            </div>
          </template>

          <p class="package-description">{{ result.description }}</p>

          <!-- 产品列表 -->
          <div class="products-section">
            <h4 class="section-title">
              <el-icon><Food /></el-icon>
              套餐内容
            </h4>
            <el-table :data="result.products" border stripe>
              <el-table-column type="index" label="序号" width="60" align="center" />
              <el-table-column prop="productName" label="产品名称" min-width="150" />
              <el-table-column prop="quantity" label="数量" width="80" align="center" />
              <el-table-column prop="unitCost" label="单位成本" width="120" align="right">
                <template #default="{ row }">
                  ¥{{ Number(row.unitCost).toFixed(2) }}
                </template>
              </el-table-column>
              <el-table-column label="小计" width="120" align="right">
                <template #default="{ row }">
                  <strong>¥{{ (Number(row.unitCost) * Number(row.quantity)).toFixed(2) }}</strong>
                </template>
              </el-table-column>
            </el-table>
          </div>

          <!-- 成本分析 -->
          <el-divider />
          <div class="cost-analysis">
            <h4 class="section-title">
              <el-icon><Money /></el-icon>
              成本分析
            </h4>
            <el-row :gutter="20">
              <el-col :xs="12" :sm="8">
                <div class="cost-item">
                  <div class="cost-label">总成本</div>
                  <div class="cost-value">¥{{ Number(result.totalCost).toFixed(2) }}</div>
                </div>
              </el-col>
              <el-col :xs="12" :sm="8">
                <div class="cost-item">
                  <div class="cost-label">建议售价</div>
                  <div class="cost-value highlight">¥{{ Number(result.suggestedPrice).toFixed(2) }}</div>
                </div>
              </el-col>
              <el-col :xs="12" :sm="8">
                <div class="cost-item">
                  <div class="cost-label">预计毛利</div>
                  <div class="cost-value profit">
                    ¥{{ (Number(result.suggestedPrice) - Number(result.totalCost)).toFixed(2) }}
                  </div>
                </div>
              </el-col>
            </el-row>
          </div>

          <!-- 搭配理由 -->
          <el-divider />
          <div class="reasoning-section">
            <h4 class="section-title">
              <el-icon><ChatDotRound /></el-icon>
              搭配理由
            </h4>
            <el-alert
              :title="result.reasoning"
              type="info"
              :closable="false"
              show-icon
            />
          </div>

          <!-- 操作按钮 -->
          <div class="actions">
            <el-button type="primary" size="large" @click="saveToDouyin">
              <el-icon><Plus /></el-icon>
              保存为抖音套餐
            </el-button>
            <el-button size="large" @click="regenerate">
              <el-icon><RefreshRight /></el-icon>
              重新生成
            </el-button>
            <el-button size="large" @click="exportResult">
              <el-icon><Download /></el-icon>
              导出方案
            </el-button>
          </div>
        </el-card>

        <!-- 空状态 -->
        <el-empty
          v-else
          description="配置搭配条件后，点击生成按钮获取AI智能推荐"
          class="empty-state"
        >
          <template #image>
            <el-icon :size="80" color="#909399"><StarFilled /></el-icon>
          </template>
          <el-button
            type="primary"
            :disabled="!serviceStatus?.isConfigured"
            @click="generatePackageWithStream"
          >
            开始生成
          </el-button>
        </el-empty>
      </el-col>
    </el-row>

    <!-- 历史记录抽屉 -->
    <el-drawer
      v-model="showHistoryDrawer"
      title="AI套餐生成历史"
      size="400px"
      :with-header="true"
      class="history-drawer"
    >
      <div class="history-content">
        <!-- 历史记录列表 -->
        <div v-if="historyList.length > 0" class="history-list">
          <el-timeline>
            <el-timeline-item
              v-for="item in historyList"
              :key="item.id"
              :timestamp="formatTime(item.timestamp)"
              placement="top"
            >
              <el-card shadow="hover" class="history-card">
                <div class="history-item-header">
                  <span class="history-name">{{ item.result.packageName }}</span>
                  <el-tag type="success" size="small">
                    {{ Number(item.result.profitRate).toFixed(1) }}%
                  </el-tag>
                </div>
                <div class="history-meta">
                  <el-tag size="small" effect="plain">{{ getServingsLabel(item.constraints.servings) }}</el-tag>
                  <span class="history-cost">成本 ¥{{ Number(item.result.totalCost).toFixed(2) }}</span>
                </div>
                <p class="history-desc">{{ item.result.description }}</p>
                <div class="history-actions">
                  <el-button
                    type="primary"
                    size="small"
                    :icon="View"
                    @click="viewHistoryItem(item)"
                  >
                    查看
                  </el-button>
                  <el-button
                    type="danger"
                    size="small"
                    :icon="Delete"
                    link
                    @click="deleteHistoryItem(item.id)"
                  >
                    删除
                  </el-button>
                </div>
              </el-card>
            </el-timeline-item>
          </el-timeline>
        </div>

        <!-- 空状态 -->
        <el-empty
          v-else
          description="暂无历史记录"
          class="history-empty"
        >
          <template #image>
            <el-icon :size="60" color="#dcdfe6"><Clock /></el-icon>
          </template>
        </el-empty>
      </div>

      <!-- 底部操作 -->
      <template #footer v-if="historyList.length > 0">
        <div class="history-footer">
          <el-button type="danger" size="small" :icon="Delete" @click="clearAllHistory">
            清空历史
          </el-button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  StarFilled,
  Setting,
  DataLine,
  Loading,
  Food,
  Money,
  ChatDotRound,
  Plus,
  RefreshRight,
  Download,
  Clock,
  Delete,
  View
} from '@element-plus/icons-vue'
import { aiApi } from '@/api/backend'
import {
  TASTE_PREFERENCES,
  SERVINGS_OPTIONS,
  DEFAULT_CONSTRAINTS,
  AI_CONFIG_OPTIONS,
  type PackageConstraints,
  type AIRecommendation,
  type AIServiceStatus,
  type AIDataSummary,
  type AIPackageHistory,
  type AIGenerationConfig
} from '@/types/ai'

const router = useRouter()

// 状态
const loading = ref(false)
const error = ref<string | null>(null)
const result = ref<AIRecommendation | null>(null)
const serviceStatus = ref<AIServiceStatus | null>(null)
const dataSummary = ref<AIDataSummary>({
  materialCount: 0,
  productCount: 0,
  lastUpdated: 0
})

// 执行步骤状态
const currentStep = ref<string>('')
const stepMessage = ref<string>('')
const stepProgress = ref<number>(0)

// 步骤配置
const stepConfig: Record<string, { label: string; icon: string; progress: number }> = {
  'start': { label: '开始生成', icon: '🚀', progress: 5 },
  'check_library': { label: '检查套餐库', icon: '📚', progress: 10 },
  'found_in_library': { label: '找到匹配套餐', icon: '✅', progress: 95 },
  'fetch_products': { label: '获取产品数据', icon: '📦', progress: 20 },
  'fetch_products_done': { label: '产品数据就绪', icon: '✅', progress: 25 },
  'fetch_packages': { label: '获取现有套餐', icon: '📋', progress: 30 },
  'fetch_packages_done': { label: '套餐数据就绪', icon: '✅', progress: 35 },
  'fetch_ai_library': { label: '获取AI成功案例', icon: '🏆', progress: 40 },
  'fetch_ai_library_done': { label: '案例数据就绪', icon: '✅', progress: 45 },
  'analyze_sales': { label: '分析销售数据', icon: '📊', progress: 50 },
  'analyze_sales_done': { label: '销售分析完成', icon: '✅', progress: 60 },
  'analyze_sales_skip': { label: '跳过销售分析', icon: '⏭️', progress: 55 },
  'build_context': { label: '构建AI上下文', icon: '🔧', progress: 65 },
  'call_ai': { label: 'AI生成套餐', icon: '🤖', progress: 70 },
  'call_ai_done': { label: 'AI生成完成', icon: '✅', progress: 90 },
  'save_to_library': { label: '保存到套餐库', icon: '💾', progress: 92 },
  'save_to_library_done': { label: '保存成功', icon: '✅', progress: 95 },
  'save_to_library_skip': { label: '跳过保存', icon: '⏭️', progress: 93 },
  'done': { label: '完成', icon: '🎉', progress: 100 },
  'error': { label: '出错了', icon: '❌', progress: 0 }
}

// 历史记录
const historyList = ref<AIPackageHistory[]>([])
const historyLoading = ref(false)
const showHistoryDrawer = ref(false)

// 约束条件
const constraints = ref<PackageConstraints>({ ...DEFAULT_CONSTRAINTS })

// AI配置折叠面板状态
const aiConfigExpanded = ref(false)

// 选项
const tastePreferences = TASTE_PREFERENCES
const servingsOptions = SERVINGS_OPTIONS
const aiConfigOptions = AI_CONFIG_OPTIONS

// 页面加载时获取数据
onMounted(async () => {
  await Promise.all([
    fetchServiceStatus(),
    fetchDataSummary(),
    loadHistoryFromStorage()
  ])
})

// 获取服务状态
const fetchServiceStatus = async () => {
  try {
    const response = await aiApi.getStatus()
    if (response.code === 200) {
      serviceStatus.value = response.data
    }
  } catch (e) {
    console.error('获取AI服务状态失败:', e)
  }
}

// 获取数据摘要
const fetchDataSummary = async () => {
  try {
    const response = await aiApi.getDataSummary()
    if (response.code === 200) {
      dataSummary.value = response.data
    }
  } catch (e) {
    console.error('获取数据摘要失败:', e)
  }
}

// 生成套餐方案
const generatePackage = async () => {
  if (!serviceStatus.value?.isConfigured) {
    ElMessage.warning('AI服务未配置，请联系管理员')
    return
  }

  loading.value = true
  error.value = null
  currentStep.value = 'start'
  stepProgress.value = 0
  stepMessage.value = '开始生成套餐...'

  try {
    const response = await aiApi.generatePackage(constraints.value)
    console.log('API响应:', response)
    if (response.code === 200 && response.data) {
      result.value = response.data
      // 保存到历史记录
      saveToHistory(constraints.value, response.data)
      ElMessage.success('套餐方案生成成功！')
    } else {
      error.value = response.message || '生成失败'
    }
  } catch (e: any) {
    error.value = e.message || '生成失败，请重试'
    console.error('生成套餐失败:', e)
  } finally {
    loading.value = false
    currentStep.value = ''
    stepProgress.value = 0
  }
}

// 流式生成套餐方案（带执行过程显示）
const generatePackageWithStream = async () => {
  if (!serviceStatus.value?.isConfigured) {
    ElMessage.warning('AI服务未配置，请联系管理员')
    return
  }

  loading.value = true
  error.value = null
  currentStep.value = 'start'
  stepProgress.value = 5
  stepMessage.value = '开始生成套餐...'

  try {
    const data = await aiApi.generatePackageStream(constraints.value, (step, stepData) => {
      currentStep.value = step
      stepMessage.value = stepData.message || stepConfig[step]?.label || step
      
      if (stepConfig[step]) {
        stepProgress.value = stepConfig[step].progress
      }
      
      console.log(`[AI步骤] ${step}:`, stepData.message || '')
    })
    
    result.value = data
    saveToHistory(constraints.value, data)
    ElMessage.success('套餐方案生成成功！')
    
  } catch (e: any) {
    error.value = e.message || '生成失败，请重试'
    console.error('生成套餐失败:', e)
    currentStep.value = 'error'
  } finally {
    loading.value = false
    stepProgress.value = 100
  }
}

// 重新生成
const regenerate = () => {
  result.value = null
  error.value = null
}

// 保存为抖音套餐
const saveToDouyin = () => {
  if (!result.value) return

  // 构建抖音套餐数据
  const packageData = {
    name: result.value.packageName,
    salePrice: result.value.suggestedPrice,
    linkedProducts: result.value.products.map(p => ({
      productId: p.productId,
      productName: p.productName,
      quantity: p.quantity,
      unitCost: p.unitCost
    }))
  }

  // 跳转到抖音套餐页面，携带数据
  router.push({
    name: 'douyin',
    query: { aiPackage: JSON.stringify(packageData) }
  })
}

// 导出方案
const exportResult = () => {
  if (!result.value) return

  const data = {
    套餐名称: result.value.packageName,
    套餐描述: result.value.description,
    总成本: result.value.totalCost,
    建议售价: result.value.suggestedPrice,
    毛利率: result.value.profitRate + '%',
    产品列表: result.value.products.map(p => ({
      产品名称: p.productName,
      数量: p.quantity,
      单位成本: p.unitCost,
      小计: p.unitCost * p.quantity
    })),
    搭配理由: result.value.reasoning
  }

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `AI套餐方案_${result.value.packageName}_${Date.now()}.json`
  link.click()
  URL.revokeObjectURL(url)

  ElMessage.success('方案已导出')
}

// 从历史记录加载
const loadHistoryFromStorage = () => {
  try {
    const stored = localStorage.getItem('aiPackageHistory')
    if (stored) {
      historyList.value = JSON.parse(stored)
    }
  } catch (e) {
    console.error('加载历史记录失败:', e)
    historyList.value = []
  }
}

// 保存到历史记录
const saveToHistory = (constraints: PackageConstraints, result: AIRecommendation) => {
  const historyItem: AIPackageHistory = {
    id: Date.now().toString(),
    timestamp: Date.now(),
    constraints: { ...constraints },
    result: { ...result },
    isAdopted: false
  }

  // 添加到列表开头
  historyList.value.unshift(historyItem)

  // 最多保留50条
  if (historyList.value.length > 50) {
    historyList.value = historyList.value.slice(0, 50)
  }

  // 保存到本地存储
  try {
    localStorage.setItem('aiPackageHistory', JSON.stringify(historyList.value))
  } catch (e) {
    console.error('保存历史记录失败:', e)
  }
}

// 查看历史记录详情
const viewHistoryItem = (item: AIPackageHistory) => {
  result.value = item.result
  // 确保 constraints 有完整的 aiConfig 结构
  constraints.value = {
    servings: item.constraints.servings ?? 1,
    minProfitRate: item.constraints.minProfitRate ?? 30,
    userPrompt: item.constraints.userPrompt ?? '',
    aiConfig: {
      considerTimeSlot: item.constraints.aiConfig?.considerTimeSlot ?? false,
      targetTimeSlot: item.constraints.aiConfig?.targetTimeSlot ?? 'lunch',
      deepAnalysis: item.constraints.aiConfig?.deepAnalysis ?? false,
      useHistoricalData: item.constraints.aiConfig?.useHistoricalData ?? true,
      creativityLevel: item.constraints.aiConfig?.creativityLevel ?? 'balanced'
    }
  }
  showHistoryDrawer.value = false
  ElMessage.success('已加载历史方案')
}

// 删除单条历史记录
const deleteHistoryItem = async (id: string) => {
  try {
    await ElMessageBox.confirm('确定要删除这条历史记录吗？', '提示', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })

    const index = historyList.value.findIndex(item => item.id === id)
    if (index > -1) {
      historyList.value.splice(index, 1)
      localStorage.setItem('aiPackageHistory', JSON.stringify(historyList.value))
      ElMessage.success('已删除')
    }
  } catch {
    // 用户取消
  }
}

// 清空所有历史记录
const clearAllHistory = async () => {
  try {
    await ElMessageBox.confirm('确定要清空所有历史记录吗？此操作不可恢复。', '警告', {
      type: 'warning',
      confirmButtonText: '清空',
      cancelButtonText: '取消'
    })

    historyList.value = []
    localStorage.removeItem('aiPackageHistory')
    ElMessage.success('历史记录已清空')
  } catch {
    // 用户取消
  }
}

// 格式化时间
const formatTime = (timestamp: number) => {
  const date = new Date(timestamp)
  return date.toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 获取人数标签
const getServingsLabel = (servings?: number) => {
  const option = SERVINGS_OPTIONS.find(opt => opt.value === servings)
  return option?.label || '单人餐'
}

// 判断是否使用了自定义AI配置
const hasCustomAIConfig = computed(() => {
  const defaultConfig = DEFAULT_CONSTRAINTS.aiConfig
  const currentConfig = constraints.value.aiConfig
  if (!defaultConfig || !currentConfig) return false

  return (
    currentConfig.creativity !== defaultConfig.creativity ||
    currentConfig.priceStrategy !== defaultConfig.priceStrategy ||
    currentConfig.focusOn !== defaultConfig.focusOn ||
    currentConfig.stylePreference !== defaultConfig.stylePreference ||
    currentConfig.targetAudience !== defaultConfig.targetAudience ||
    currentConfig.considerTimeSlot !== defaultConfig.considerTimeSlot ||
    currentConfig.deepAnalysis !== defaultConfig.deepAnalysis ||
    currentConfig.learningDepth !== defaultConfig.learningDepth
  )
})

// 可见步骤列表（用于显示）
const visibleSteps = computed(() => {
  const steps = [
    'fetch_products',
    'fetch_packages', 
    'fetch_ai_library',
    'analyze_sales',
    'build_context',
    'call_ai',
    'save_to_library'
  ]
  const result: Record<string, { label: string; icon: string; progress: number }> = {}
  steps.forEach(key => {
    if (stepConfig[key]) {
      result[key] = stepConfig[key]
    }
  })
  return result
})

// 获取创意程度提示
const getCreativityHint = (level: number) => {
  if (level <= 3) return 'AI将生成保守、传统的套餐搭配'
  if (level <= 6) return 'AI会在经典基础上适当创新'
  if (level <= 8) return 'AI会尝试新颖有创意的搭配'
  return 'AI将大胆创新，可能产生惊喜组合'
}

// 重置AI配置
const resetAIConfig = () => {
  constraints.value.aiConfig = { ...DEFAULT_CONSTRAINTS.aiConfig! }
  ElMessage.success('AI配置已恢复默认')
}
</script>

<style scoped lang="scss">
.ai-package-view {
  padding: 20px;
  max-width: 1400px;
  margin: 0 auto;
}

.page-header-simple {
  margin-bottom: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;

  .header-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .history-badge {
    margin-left: 4px;
  }
}

.page-title {
  font-size: 18px;
  font-weight: 600;
}

.content-row {
  margin-top: 20px;
}

.left-panel {
  .constraints-form {
    .slider-wrapper {
      display: flex;
      align-items: center;
      gap: 16px;

      .el-slider {
        flex: 1;
        width: 100%;
      }

      .slider-value {
        min-width: 50px;
        text-align: right;
        font-weight: 600;
        color: #409EFF;
      }
    }
  }
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.loading-card {
  .loading-content {
    padding: 20px;

    .process-visual {
      display: flex;
      align-items: center;
      gap: 20px;
      padding: 20px;
      background: linear-gradient(135deg, #667eea15 0%, #764ba215 100%);
      border-radius: 12px;
      margin-bottom: 20px;

      .process-icon {
        .step-icon {
          font-size: 48px;
          animation: pulse 1.5s ease-in-out infinite;
        }
      }

      .process-info {
        flex: 1;

        .process-title {
          font-size: 16px;
          font-weight: 600;
          color: #303133;
          margin: 0 0 12px 0;
        }
      }
    }

    .steps-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 16px;

      .step-item {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 12px;
        background: #f5f7fa;
        border-radius: 20px;
        font-size: 13px;
        color: #909399;
        transition: all 0.3s ease;

        .step-icon-small {
          font-size: 14px;
        }

        &.active {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: #fff;
          transform: scale(1.05);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
        }

        &.done {
          background: #67c23a20;
          color: #67c23a;
        }
      }
    }

    .loading-text {
      margin-top: 20px;
      text-align: center;
      color: #909399;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
  }
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

.error-alert {
  margin-bottom: 20px;
}

.result-card {
  .result-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;

    .package-title {
      display: flex;
      align-items: center;
      gap: 10px;

      .magic-icon {
        color: #409EFF;
        font-size: 24px;
      }

      .package-name {
        font-size: 20px;
        font-weight: 600;
      }
    }
  }

  .package-description {
    color: #606266;
    font-size: 14px;
    margin-bottom: 20px;
    padding: 12px;
    background: #f5f7fa;
    border-radius: 4px;
  }

  .section-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
    margin-bottom: 16px;
    color: #303133;
  }

  .products-section {
    margin-bottom: 20px;
  }

  .cost-analysis {
    .cost-item {
      text-align: center;
      padding: 16px;
      background: #f5f7fa;
      border-radius: 8px;

      .cost-label {
        font-size: 12px;
        color: #909399;
        margin-bottom: 8px;
      }

      .cost-value {
        font-size: 20px;
        font-weight: 600;
        color: #303133;

        &.highlight {
          color: #409EFF;
        }

        &.profit {
          color: #67C23A;
        }
      }
    }
  }

  .reasoning-section {
    margin-bottom: 20px;
  }

  .actions {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    justify-content: center;
    padding-top: 20px;
    border-top: 1px solid #ebeef5;
  }
}

.empty-state {
  padding: 60px 20px;
}

.mr-1 {
  margin-right: 4px;
}

// AI配置折叠面板样式
.ai-config-collapse {
  margin: 16px 0;
  border: 1px solid #e4e7ed;
  border-radius: 4px;

  .collapse-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 500;

    .config-tag {
      margin-left: 8px;
    }
  }

  .ai-config-content {
    padding: 10px 0;

    .slider-with-labels {
      display: flex;
      align-items: center;
      gap: 12px;

      .slider-label {
        font-size: 12px;
        color: #909399;
        white-space: nowrap;
      }

      .creativity-slider {
        flex: 1;
      }

      .slider-value {
        min-width: 36px;
        text-align: center;
      }
    }

    .config-hint {
      font-size: 12px;
      color: #909399;
      margin-top: 4px;
      line-height: 1.4;
    }

    :deep(.el-form-item) {
      margin-bottom: 16px;

      &:last-child {
        margin-bottom: 0;
      }
    }

    :deep(.el-radio-group) {
      flex-wrap: wrap;
      gap: 8px;

      .el-radio-button {
        margin-right: 0;
      }
    }
  }
}

// 历史记录抽屉样式
.history-drawer {
  .history-content {
    padding: 10px;
  }

  .history-list {
    .history-card {
      margin-bottom: 10px;

      .history-item-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;

        .history-name {
          font-weight: 600;
          font-size: 14px;
          color: #303133;
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          margin-right: 8px;
        }
      }

      .history-meta {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 8px;

        .history-cost {
          font-size: 12px;
          color: #909399;
        }
      }

      .history-desc {
        font-size: 12px;
        color: #606266;
        line-height: 1.5;
        margin: 0 0 12px 0;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .history-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
    }
  }

  .history-empty {
    padding: 60px 20px;
  }

  .history-footer {
    padding: 10px;
    text-align: center;
  }
}

// 响应式调整 - 卡片式布局
@media (max-width: 768px) {
  .ai-package-view {
    padding: 8px;
    background: #f5f7fa;
    min-height: 100vh;
  }

  .page-header-simple {
    flex-direction: row;
    gap: 8px;
    align-items: center;
    padding: 12px 16px;
    background: #fff;
    border-radius: 12px;
    margin-bottom: 12px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.06);

    .header-left {
      width: auto;
      justify-content: flex-start;
      gap: 8px;
    }

    .page-title {
      font-size: 16px;
      font-weight: 600;
    }
  }

  .content-row {
    margin-top: 0;
  }

  // 左侧配置面板 - 卡片式
  .left-panel {
    margin-bottom: 12px;

    :deep(.el-card) {
      border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.06);
      border: none;

      .el-card__header {
        padding: 16px;
        border-bottom: 1px solid #f0f0f0;
      }
    }

    .constraints-form {
      .el-form-item {
        margin-bottom: 20px;
        padding: 16px;
        background: #fafafa;
        border-radius: 8px;

        &__label {
          font-weight: 600;
          font-size: 14px;
          color: #303133;
          margin-bottom: 12px;
        }
      }

      // 套餐人数 - 卡片式按钮
      .el-radio-group {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 8px;
        width: 100%;

        .el-radio-button {
          flex: none;
          min-width: auto;

          .el-radio-button__inner {
            width: 100%;
            padding: 16px 8px;
            font-size: 14px;
            border-radius: 8px !important;
            border: 1px solid #dcdfe6;
            background: #fff;
            box-shadow: 0 2px 4px rgba(0,0,0,0.04);
            transition: all 0.3s;

            &:active {
              transform: scale(0.98);
            }
          }

          &.is-active .el-radio-button__inner {
            background: #409EFF;
            border-color: #409EFF;
            box-shadow: 0 4px 12px rgba(64,158,255,0.3);
          }
        }
      }

      // 滑块区域
      .slider-wrapper {
        flex-direction: column;
        gap: 12px;
        align-items: stretch;
        padding: 12px;
        background: #fff;
        border-radius: 8px;

        .el-slider {
          width: 100%;
        }

        .slider-value {
          text-align: center;
          min-width: auto;
          font-size: 18px;
          font-weight: 600;
          color: #409EFF;
        }
      }

      // AI提示词
      .el-textarea {
        .el-textarea__inner {
          border-radius: 8px;
          padding: 12px;
          font-size: 14px;
          line-height: 1.6;
        }
      }
    }
  }

  // AI配置面板 - 卡片式
  .ai-config-collapse {
    margin: 12px 0;
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 2px 8px rgba(0,0,0,0.04);

    .el-collapse-item__header {
      padding: 16px;
      font-size: 14px;
      font-weight: 600;
      background: #fff;
    }

    .ai-config-content {
      padding: 16px;
      background: #fafafa;

      .el-form-item {
        margin-bottom: 20px;
        padding: 16px;
        background: #fff;
        border-radius: 8px;
        box-shadow: 0 1px 3px rgba(0,0,0,0.04);

        &__label {
          font-weight: 600;
          font-size: 13px;
          margin-bottom: 12px;
        }
      }

      // 创意程度滑块
      .slider-with-labels {
        flex-direction: column;
        gap: 12px;

        .creativity-slider {
          width: 100%;
        }

        .slider-label {
          font-size: 12px;
          color: #909399;
        }

        .slider-value {
          background: #409EFF;
          color: #fff;
          padding: 4px 12px;
          border-radius: 12px;
          font-weight: 600;
        }
      }

      // 选项按钮 - 卡片式
      :deep(.el-radio-group) {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 8px;

        .el-radio-button {
          flex: none;
          min-width: auto;

          .el-radio-button__inner {
            width: 100%;
            padding: 12px 8px;
            font-size: 13px;
            border-radius: 8px !important;
            border: 1px solid #e4e7ed;
            background: #fff;
            line-height: 1.4;
            white-space: normal;
            height: auto;
            min-height: 44px;
            display: flex;
            align-items: center;
            justify-content: center;
            text-align: center;
          }

          &.is-active .el-radio-button__inner {
            background: #67C23A;
            border-color: #67C23A;
            box-shadow: 0 4px 12px rgba(103,194,58,0.3);
          }
        }
      }

      .config-hint {
        font-size: 12px;
        color: #909399;
        margin-top: 8px;
        padding: 8px 12px;
        background: #f5f7fa;
        border-radius: 6px;
      }
    }
  }

  // 生成按钮 - 悬浮卡片式
  .el-button[type="primary"] {
    width: 100%;
    padding: 16px 24px;
    font-size: 16px;
    font-weight: 600;
    border-radius: 12px;
    box-shadow: 0 4px 16px rgba(64,158,255,0.3);
    margin-top: 8px;

    &:active {
      transform: translateY(2px);
      box-shadow: 0 2px 8px rgba(64,158,255,0.3);
    }
  }

  // 结果卡片
  .result-card {
    border-radius: 12px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.08);
    border: none;
    overflow: hidden;

    :deep(.el-card__header) {
      padding: 16px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: #fff;
      border-bottom: none;
    }

    .result-header {
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;

      .package-title {
        .magic-icon {
          font-size: 24px;
          color: #fff;
        }

        .package-name {
          font-size: 18px;
          font-weight: 600;
          color: #fff;
        }
      }

      .el-tag {
        background: rgba(255,255,255,0.2);
        border-color: rgba(255,255,255,0.3);
        color: #fff;
        font-weight: 600;
      }
    }

    .package-description {
      font-size: 14px;
      padding: 16px;
      background: #f8f9fa;
      border-radius: 8px;
      margin: 16px;
      line-height: 1.8;
      color: #606266;
    }

    // 产品表格
    .products-section {
      padding: 0 16px;

      .section-title {
        font-size: 15px;
        font-weight: 600;
        margin-bottom: 12px;
      }
    }

    // 成本分析 - 卡片式
    .cost-analysis {
      padding: 0 16px 16px;

      .el-row {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
      }

      .cost-item {
        padding: 16px 8px;
        background: #fff;
        border-radius: 12px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.06);
        border: 1px solid #f0f0f0;

        .cost-label {
          font-size: 11px;
          color: #909399;
          margin-bottom: 8px;
        }

        .cost-value {
          font-size: 16px;
          font-weight: 700;

          &.highlight {
            color: #409EFF;
          }

          &.profit {
            color: #67C23A;
          }
        }
      }
    }

    // 搭配理由
    .reasoning-section {
      padding: 0 16px;

      .el-alert {
        border-radius: 8px;
      }
    }

    // 操作按钮
    .actions {
      flex-direction: column;
      gap: 10px;
      padding: 16px;

      .el-button {
        width: 100%;
        margin: 0;
        padding: 14px 24px;
        font-size: 15px;
        border-radius: 10px;

        &:active {
          transform: scale(0.98);
        }
      }
    }
  }

  // 历史记录抽屉
  .history-drawer {
    .el-drawer {
      width: 100% !important;
      border-radius: 16px 16px 0 0;
    }

    .history-content {
      padding: 12px;
    }

    .history-card {
      border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.06);
      margin-bottom: 12px;

      .history-item-header {
        .history-name {
          font-size: 14px;
          font-weight: 600;
        }
      }

      .history-desc {
        font-size: 12px;
        color: #606266;
        line-height: 1.6;
      }
    }
  }

  // 空状态
  .empty-state {
    padding: 40px 20px;
    background: #fff;
    border-radius: 12px;
    margin: 12px 0;
  }
}

// 小屏幕手机额外优化
@media (max-width: 480px) {
  .left-panel {
    .constraints-form {
      .el-form-item {
        padding: 12px;
      }

      .el-radio-group {
        .el-radio-button {
          .el-radio-button__inner {
            padding: 14px 6px;
            font-size: 13px;
          }
        }
      }
    }
  }

  .result-card {
    .result-header {
      .package-title {
        .package-name {
          font-size: 16px;
        }
      }
    }

    .cost-analysis {
      .cost-item {
        padding: 12px 6px;

        .cost-value {
          font-size: 14px;
        }
      }
    }
  }
}
</style>
