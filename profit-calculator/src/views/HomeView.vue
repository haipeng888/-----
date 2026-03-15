<template>
  <div class="home">
    <!-- 欢迎区域 -->
    <div class="welcome-section">
      <div class="welcome-content">
        <div class="welcome-icon">
          <el-icon size="48"><TrendCharts /></el-icon>
        </div>
        <div class="welcome-text">
          <h1>欢迎使用不老基成本分析</h1>
          <p class="subtitle">高效、精准、便捷的毛利测算解决方案，助力您的业务决策</p>
        </div>
      </div>
      <div class="welcome-actions">
        <el-button type="primary" size="large" @click="$router.push('/chat-ai-package')" class="ai-btn">
          <el-icon><ChatDotRound /></el-icon>
          <span>AI对话式套餐</span>
        </el-button>
        <el-button size="large" @click="$router.push('/ai-package')">
          <el-icon><StarFilled /></el-icon>
          <span>AI智能套餐</span>
        </el-button>
        <el-button size="large" @click="$router.push('/calculator')">
          <el-icon><Cpu /></el-icon>
          <span>开始测算</span>
        </el-button>
      </div>
    </div>

    <!-- 统计卡片区域 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :xs="24" :sm="12" :md="8">
        <div class="stat-card" @click="$router.push('/materials')">
          <div class="stat-bg-icon blue">
            <el-icon><Box /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-icon blue">
              <el-icon><Box /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ materialCount }}</div>
              <div class="stat-label">原料种类</div>
              <div class="stat-trend">
                <el-icon><ArrowUp /></el-icon>
                <span>本月新增 {{ newMaterialsThisMonth }} 种</span>
              </div>
            </div>
          </div>
        </div>
      </el-col>
      <el-col :xs="24" :sm="12" :md="8">
        <div class="stat-card" @click="$router.push('/products')">
          <div class="stat-bg-icon green">
            <el-icon><Food /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-icon green">
              <el-icon><Food /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ productCount }}</div>
              <div class="stat-label">产品配方</div>
              <div class="stat-trend">
                <el-icon><ArrowUp /></el-icon>
                <span>本月新增 {{ newProductsThisMonth }} 个</span>
              </div>
            </div>
          </div>
        </div>
      </el-col>
      <el-col :xs="24" :sm="12" :md="8">
        <div class="stat-card" @click="$router.push('/calculator')">
          <div class="stat-bg-icon orange">
            <el-icon><TrendCharts /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-icon orange">
              <el-icon><TrendCharts /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ avgProfitRate }}%</div>
              <div class="stat-label">平均毛利率</div>
              <div class="stat-trend positive">
                <el-icon><ArrowUp /></el-icon>
                <span>较上月 +2.3%</span>
              </div>
            </div>
          </div>
        </div>
      </el-col>
      <el-col :xs="24" :sm="12" :md="8">
        <div class="stat-card ai-stat-card" @click="$router.push('/ai-package')">
          <div class="stat-bg-icon ai">
            <el-icon><StarFilled /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-icon ai">
              <el-icon><StarFilled /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">AI</div>
              <div class="stat-label">智能套餐生成</div>
              <div class="stat-trend ai-trend">
                <el-icon><StarFilled /></el-icon>
                <span>基于销售数据学习</span>
              </div>
            </div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 快捷操作区域 -->
    <el-row :gutter="20" class="quick-section">
      <el-col :span="24">
        <el-card class="quick-card" shadow="never">
          <template #header>
            <div class="card-header">
              <div class="header-title">
                <el-icon><MagicStick /></el-icon>
                <span>快捷入口</span>
              </div>
              <el-link type="primary" :underline="false" @click="$router.push('/calculator')">
                查看全部
                <el-icon class="el-icon--right"><ArrowRight /></el-icon>
              </el-link>
            </div>
          </template>
          <div class="quick-grid">
            <div class="quick-item" @click="$router.push('/chat-ai-package')">
              <div class="quick-icon ai-gradient">
                <el-icon><ChatDotRound /></el-icon>
              </div>
              <div class="quick-text">
                <h4>AI对话式套餐</h4>
                <p>像聊天一样生成套餐，支持多轮对话</p>
              </div>
              <el-icon class="quick-arrow"><ArrowRight /></el-icon>
            </div>
            <div class="quick-item" @click="$router.push('/ai-package')">
              <div class="quick-icon ai-gradient">
                <el-icon><StarFilled /></el-icon>
              </div>
              <div class="quick-text">
                <h4>AI智能套餐</h4>
                <p>智能生成套餐方案，学习销售数据</p>
              </div>
              <el-icon class="quick-arrow"><ArrowRight /></el-icon>
            </div>
            <div class="quick-item" @click="$router.push('/materials')">
              <div class="quick-icon blue">
                <el-icon><Box /></el-icon>
              </div>
              <div class="quick-text">
                <h4>原料档案</h4>
                <p>管理原料信息和价格</p>
              </div>
              <el-icon class="quick-arrow"><ArrowRight /></el-icon>
            </div>
            <div class="quick-item" @click="$router.push('/products')">
              <div class="quick-icon green">
                <el-icon><Food /></el-icon>
              </div>
              <div class="quick-text">
                <h4>产品配方</h4>
                <p>配置产品配方明细</p>
              </div>
              <el-icon class="quick-arrow"><ArrowRight /></el-icon>
            </div>
            <div class="quick-item" @click="$router.push('/calculator')">
              <div class="quick-icon orange">
                <el-icon><Cpu /></el-icon>
              </div>
              <div class="quick-text">
                <h4>毛利测算</h4>
                <p>快速测算产品毛利</p>
              </div>
              <el-icon class="quick-arrow"><ArrowRight /></el-icon>
            </div>
            <div class="quick-item" @click="$router.push('/douyin')">
              <div class="quick-icon purple">
                <el-icon><VideoPlay /></el-icon>
              </div>
              <div class="quick-text">
                <h4>抖音团购</h4>
                <p>管理抖音团购套餐</p>
              </div>
              <el-icon class="quick-arrow"><ArrowRight /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 最近动态区域 -->
    <el-row :gutter="20" class="activity-section">
      <el-col :xs="24" :lg="16">
        <el-card class="activity-card" shadow="never">
          <template #header>
            <div class="card-header">
              <div class="header-title">
                <el-icon><Clock /></el-icon>
                <span>最近测算记录</span>
              </div>
              <el-link type="primary" :underline="false" @click="$router.push('/calculator')">
                查看更多
              </el-link>
            </div>
          </template>
          <div class="activity-list">
            <div v-for="(item, index) in recentActivities" :key="index" class="activity-item">
              <div class="activity-icon" :class="item.type">
                <el-icon>
                  <component :is="item.iconComponent" />
                </el-icon>
              </div>
              <div class="activity-content">
                <div class="activity-title">{{ item.title }}</div>
                <div class="activity-desc">{{ item.desc }}</div>
              </div>
              <div class="activity-time">{{ item.time }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="8">
        <el-card class="tips-card" shadow="never">
          <template #header>
            <div class="card-header">
              <div class="header-title">
                <el-icon><InfoFilled /></el-icon>
                <span>使用提示</span>
              </div>
            </div>
          </template>
          <div class="tips-list">
            <div class="tip-item">
              <el-icon class="tip-icon"><CircleCheck /></el-icon>
              <span>定期更新原料价格，确保成本计算准确</span>
            </div>
            <div class="tip-item">
              <el-icon class="tip-icon"><CircleCheck /></el-icon>
              <span>使用批量导入功能快速录入数据</span>
            </div>
            <div class="tip-item">
              <el-icon class="tip-icon"><CircleCheck /></el-icon>
              <span>关注毛利率变化，及时调整定价策略</span>
            </div>
            <div class="tip-item">
              <el-icon class="tip-icon"><CircleCheck /></el-icon>
              <span>导出数据备份，防止数据丢失</span>
            </div>
          </div>
          <el-divider />
          <div class="support-section">
            <h4>需要帮助？</h4>
            <p>遇到问题可以查看帮助文档或联系技术支持</p>
            <el-button type="primary" plain class="support-btn" @click="showHelp">
              <el-icon><QuestionFilled /></el-icon>
              查看帮助
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { 
  Box, 
  Food, 
  TrendCharts, 
  Cpu,
  MagicStick,
  ArrowRight,
  Clock,
  InfoFilled,
  CircleCheck,
  QuestionFilled,
  ArrowUp,
  Document,
  VideoCamera,
  Edit,
  CirclePlus,
  Delete,
  Download,
  Upload,
  StarFilled,
  ChatDotRound
} from '@element-plus/icons-vue'
import { useMaterialsStore } from '@/stores/materials'
import { useProductsStore } from '@/stores/products'
import { useCalculationsStore } from '@/stores/calculations'
import { useOperationLogsStore } from '@/stores/operationLogs'
import type { OperationLog } from '@/types/operation'
import type { CalculationRecord } from '@/types/calculation'

const materialsStore = useMaterialsStore()
const productsStore = useProductsStore()
const calculationsStore = useCalculationsStore()
const operationLogsStore = useOperationLogsStore()

// 定义事件
const emit = defineEmits(['show-help'])

// 显示帮助文档
const showHelp = () => {
  emit('show-help')
}

// 真实数据统计
const materialCount = computed(() => materialsStore.materials.length)
const productCount = computed(() => productsStore.products.length)

// 计算真实的平均毛利率（基于测算记录）
const avgProfitRate = computed(() => {
  const records = calculationsStore.sortedRecords
  if (records.length === 0) return '0.0'
  const totalRate = records.reduce((sum, record) => sum + record.result.profitRate, 0)
  return (totalRate / records.length).toFixed(1)
})

// 计算本月新增数量
const currentMonth = new Date().getMonth()
const currentYear = new Date().getFullYear()

const newMaterialsThisMonth = computed(() => {
  return materialsStore.materials.filter(m => {
    const date = new Date(m.createdAt)
    return date.getMonth() === currentMonth && date.getFullYear() === currentYear
  }).length
})

const newProductsThisMonth = computed(() => {
  return productsStore.products.filter(p => {
    const date = new Date(p.createdAt)
    return date.getMonth() === currentMonth && date.getFullYear() === currentYear
  }).length
})

// 格式化时间显示
const formatTimeAgo = (timestamp: number) => {
  const now = Date.now()
  const diff = now - timestamp
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 30) return `${days}天前`
  return new Date(timestamp).toLocaleDateString('zh-CN')
}

// 获取操作类型对应的图标
const getOperationIcon = (type: string) => {
  const iconMap: Record<string, any> = {
    'create': CirclePlus,
    'update': Edit,
    'delete': Delete,
    'import': Download,
    'export': Upload,
    'calculate': Cpu
  }
  return iconMap[type] || Document
}

// 获取操作类型对应的颜色
const getOperationType = (type: string) => {
  const typeMap: Record<string, string> = {
    'create': 'success',
    'update': 'warning',
    'delete': 'danger',
    'import': 'info',
    'export': 'primary',
    'calculate': 'primary'
  }
  return typeMap[type] || 'info'
}

// 真实的最近活动列表（从操作日志和测算记录合并）
const recentActivities = computed(() => {
  const activities: any[] = []
  
  // 添加操作日志
  const logs = operationLogsStore.recentLogs.slice(0, 5)
  logs.forEach((log: OperationLog) => {
    activities.push({
      type: getOperationType(log.type),
      iconComponent: getOperationIcon(log.type),
      title: log.description,
      desc: `操作人: ${log.operator}`,
      time: formatTimeAgo(log.timestamp),
      timestamp: log.timestamp
    })
  })
  
  // 添加测算记录
  const records = calculationsStore.sortedRecords.slice(0, 5)
  records.forEach((record: CalculationRecord) => {
    activities.push({
      type: 'primary',
      iconComponent: Cpu,
      title: `毛利测算 - ${record.name}`,
      desc: `毛利率: ${record.result.profitRate.toFixed(1)}%，毛利额: ¥${record.result.profit.toFixed(2)}`,
      time: formatTimeAgo(record.createdAt),
      timestamp: record.createdAt
    })
  })
  
  // 按时间排序并取前5条
  return activities
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 5)
})
</script>

<style scoped>
.home {
  max-width: 1400px;
  margin: 0 auto;
}

/* 欢迎区域 - 现代风格 */
.welcome-section {
  background: linear-gradient(135deg, #2563eb 0%, #3b82f6 50%, #06b6d4 100%);
  border-radius: var(--radius-lg);
  padding: 40px;
  margin-bottom: 32px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: var(--shadow-md);
  position: relative;
  overflow: hidden;
}

.welcome-section::before {
  content: '';
  position: absolute;
  top: -50%;
  right: -20%;
  width: 600px;
  height: 600px;
  background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
  border-radius: 50%;
}

.welcome-content {
  display: flex;
  align-items: center;
  gap: 24px;
  position: relative;
  z-index: 1;
}

.welcome-icon {
  width: 80px;
  height: 80px;
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(10px);
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.welcome-text h1 {
  color: white;
  font-size: 28px;
  margin: 0 0 8px 0;
  font-weight: 700;
  letter-spacing: -0.5px;
}

.subtitle {
  color: rgba(255, 255, 255, 0.85);
  font-size: 16px;
  margin: 0;
  font-weight: 400;
}

.welcome-actions {
  display: flex;
  gap: 12px;
  position: relative;
  z-index: 1;
}

.welcome-actions .el-button {
  padding: 12px 24px;
  font-size: 15px;
}

.welcome-actions .el-button--default {
  background: rgba(255, 255, 255, 0.15);
  border-color: rgba(255, 255, 255, 0.3);
  color: white;
}

.welcome-actions .el-button--default:hover {
  background: rgba(255, 255, 255, 0.25);
  border-color: rgba(255, 255, 255, 0.5);
  color: white;
}

/* 统计卡片 - 现代风格 */
.stats-row {
  margin-bottom: 32px;
}

.stat-card {
  background: white;
  border-radius: var(--radius-md);
  padding: 24px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--slate-200);
  transition: all 0.3s ease;
  cursor: pointer;
  position: relative;
  overflow: hidden;
}

.stat-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-4px);
}

.stat-bg-icon {
  position: absolute;
  right: -20px;
  bottom: -20px;
  font-size: 120px;
  opacity: 0.03;
  color: var(--slate-800);
}

.stat-bg-icon.blue { color: #2563eb; }
.stat-bg-icon.green { color: #10b981; }
.stat-bg-icon.orange { color: #f59e0b; }

.stat-content {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  position: relative;
  z-index: 1;
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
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

.stat-icon.ai {
  background: linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%);
  color: #7c3aed;
}

.stat-bg-icon.ai {
  color: #8b5cf6;
}

.ai-stat-card {
  background: linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%);
  border: 1px solid #ddd6fe;
}

.ai-stat-card:hover {
  box-shadow: 0 8px 25px rgba(139, 92, 246, 0.15);
}

.ai-trend {
  color: #7c3aed;
  font-weight: 600;
}

.ai-trend .el-icon {
  color: #7c3aed;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

/* AI快捷入口图标 */
.quick-icon.ai-gradient {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);
}

/* AI按钮特殊样式 */
.ai-btn {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
  border-color: transparent;
  box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);
}

.ai-btn:hover {
  background: linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%);
  box-shadow: 0 6px 16px rgba(139, 92, 246, 0.4);
}

.stat-icon .el-icon {
  font-size: 28px;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: var(--slate-800);
  margin-bottom: 4px;
  line-height: 1;
  letter-spacing: -1px;
}

.stat-label {
  font-size: 14px;
  color: var(--slate-500);
  font-weight: 500;
  margin-bottom: 8px;
}

.stat-trend {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--slate-500);
  font-weight: 500;
}

.stat-trend .el-icon {
  font-size: 14px;
  color: var(--success);
}

.stat-trend.positive {
  color: var(--success);
}

/* 快捷操作区域 */
.quick-section {
  margin-bottom: 32px;
}

.quick-card {
  border-radius: var(--radius-md);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 16px;
  color: var(--slate-800);
}

.header-title .el-icon {
  color: var(--primary);
  font-size: 20px;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}

.quick-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: var(--slate-50);
  border-radius: var(--radius);
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid transparent;
}

.quick-item:hover {
  background: white;
  border-color: var(--slate-200);
  box-shadow: var(--shadow-sm);
  transform: translateY(-2px);
}

.quick-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.quick-icon.blue {
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  color: #2563eb;
}

.quick-icon.green {
  background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%);
  color: #059669;
}

.quick-icon.orange {
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  color: #d97706;
}

.quick-icon.purple {
  background: linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%);
  color: #6366f1;
}

.quick-icon .el-icon {
  font-size: 24px;
}

.quick-text {
  flex: 1;
}

.quick-text h4 {
  margin: 0 0 4px 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--slate-800);
}

.quick-text p {
  margin: 0;
  font-size: 13px;
  color: var(--slate-500);
}

.quick-arrow {
  color: var(--slate-400);
  font-size: 18px;
  transition: all 0.2s ease;
}

.quick-item:hover .quick-arrow {
  color: var(--primary);
  transform: translateX(4px);
}

/* 最近动态区域 */
.activity-section {
  margin-bottom: 24px;
}

.activity-card,
.tips-card {
  height: 100%;
}

.activity-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.activity-item {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 16px;
  background: var(--slate-50);
  border-radius: var(--radius);
  transition: all 0.2s ease;
}

.activity-item:hover {
  background: var(--primary-lighter);
}

.activity-icon {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.activity-icon.primary {
  background: var(--primary-light);
  color: var(--primary);
}

.activity-icon.success {
  background: var(--success-light);
  color: var(--success);
}

.activity-icon.warning {
  background: var(--warning-light);
  color: var(--warning);
}

.activity-icon.info {
  background: var(--info-light);
  color: var(--info);
}

.activity-icon .el-icon {
  font-size: 20px;
}

.activity-content {
  flex: 1;
}

.activity-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--slate-800);
  margin-bottom: 4px;
}

.activity-desc {
  font-size: 13px;
  color: var(--slate-500);
}

.activity-time {
  font-size: 12px;
  color: var(--slate-400);
  font-weight: 500;
  white-space: nowrap;
}

/* 提示卡片 */
.tips-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.tip-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 14px;
  color: var(--slate-600);
  line-height: 1.5;
}

.tip-icon {
  color: var(--success);
  font-size: 18px;
  flex-shrink: 0;
  margin-top: 1px;
}

.support-section {
  text-align: center;
  padding: 8px 0;
}

.support-section h4 {
  margin: 0 0 8px 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--slate-800);
}

.support-section p {
  margin: 0 0 16px 0;
  font-size: 13px;
  color: var(--slate-500);
}

.support-btn {
  width: 100%;
}

/* 响应式 - 平板 */
@media (max-width: 1024px) {
  .welcome-section {
    padding: 32px;
  }

  .welcome-text h1 {
    font-size: 26px;
  }

  .quick-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

/* 响应式 - 手机 */
@media (max-width: 768px) {
  .home {
    padding: 0;
  }

  .welcome-section {
    flex-direction: column;
    text-align: center;
    padding: 24px 20px;
    gap: 20px;
    margin-bottom: 20px;
    border-radius: var(--radius-md);
  }

  .welcome-content {
    flex-direction: column;
    gap: 16px;
  }

  .welcome-icon {
    width: 64px;
    height: 64px;
  }

  .welcome-text h1 {
    font-size: 22px;
    margin-bottom: 6px;
  }

  .subtitle {
    font-size: 14px;
  }

  .welcome-actions {
    flex-direction: column;
    width: 100%;
    gap: 10px;
  }

  .welcome-actions .el-button {
    width: 100%;
    padding: 14px 24px;
    font-size: 15px;
  }

  .stats-row {
    margin-bottom: 20px;
  }

  .stat-card {
    margin-bottom: 12px;
    padding: 16px;
  }

  .stat-icon {
    width: 48px;
    height: 48px;
  }

  .stat-value {
    font-size: 24px;
  }

  .quick-section {
    margin-bottom: 20px;
  }

  .quick-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .quick-item {
    padding: 16px;
  }

  .activity-section {
    margin-bottom: 16px;
  }

  .activity-item {
    flex-wrap: wrap;
    padding: 12px;
  }

  .activity-content {
    min-width: 0;
  }

  .activity-title {
    font-size: 13px;
    word-break: break-all;
  }

  .activity-desc {
    font-size: 12px;
  }

  .activity-time {
    width: 100%;
    text-align: right;
    margin-top: 8px;
    font-size: 11px;
  }

  .tips-card {
    margin-top: 16px;
  }

  .tip-item {
    font-size: 13px;
  }
}

/* 响应式 - 小屏手机 */
@media (max-width: 480px) {
  .welcome-section {
    padding: 20px 16px;
  }

  .welcome-text h1 {
    font-size: 20px;
  }

  .subtitle {
    font-size: 13px;
  }

  .stat-card {
    padding: 14px;
  }

  .stat-icon {
    width: 40px;
    height: 40px;
  }

  .stat-icon .el-icon {
    font-size: 22px;
  }

  .stat-value {
    font-size: 20px;
  }

  .stat-label {
    font-size: 12px;
  }

  .quick-icon {
    width: 40px;
    height: 40px;
  }

  .quick-icon .el-icon {
    font-size: 20px;
  }

  .quick-text h4 {
    font-size: 14px;
  }

  .quick-text p {
    font-size: 12px;
  }

  .activity-icon {
    width: 36px;
    height: 36px;
  }

  .activity-icon .el-icon {
    font-size: 18px;
  }
}
</style>
