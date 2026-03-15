<template>
  <div class="chat-ai-package-view">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <el-button @click="goBack" :icon="ArrowLeft" text>返回</el-button>
        <h2 class="page-title">
          <el-icon class="title-icon"><ChatDotRound /></el-icon>
          AI对话式套餐生成
        </h2>
      </div>
      <div class="header-right">
        <el-tag v-if="serviceStatus?.isConfigured" type="success" effect="dark">
          <el-icon><CircleCheck /></el-icon>
          AI服务正常
        </el-tag>
        <el-tag v-else type="danger" effect="dark">
          <el-icon><CircleClose /></el-icon>
          AI服务未配置
        </el-tag>
        <el-button 
          v-if="sessionId" 
          type="info" 
          size="small" 
          :icon="RefreshRight"
          @click="startNewChat"
        >
          新对话
        </el-button>
      </div>
    </div>

    <div class="main-content">
      <!-- 左侧：聊天区域 -->
      <div class="chat-section">
        <div class="chat-container" ref="chatContainerRef">
          <!-- 欢迎消息 -->
          <div v-if="messages.length === 0" class="welcome-message">
            <div class="welcome-icon">🤖</div>
            <h3>AI套餐助手</h3>
            <p>我可以帮你：</p>
            <div class="feature-tags">
              <el-tag type="primary" effect="light">📊 查询销售数据</el-tag>
              <el-tag type="success" effect="light">🎯 生成套餐方案</el-tag>
              <el-tag type="warning" effect="light">💡 分析市场趋势</el-tag>
            </div>
            <p class="hint">试着说："帮我生成一个双人餐" 或 "最近什么卖得最好"</p>
          </div>

          <!-- 消息列表 -->
          <div v-else class="message-list">
            <div 
              v-for="msg in messages" 
              :key="msg.id"
              class="message-item"
              :class="msg.role"
            >
              <div class="message-avatar">
                <el-avatar 
                  :size="40" 
                  :icon="msg.role === 'user' ? UserFilled : ChatDotRound"
                  :class="msg.role"
                />
              </div>
              <div class="message-content">
                <div class="message-bubble">
                  <div class="message-text" v-html="formatMessage(msg.content)"></div>
                  
                  <!-- 快捷操作按钮 -->
                  <div v-if="msg.metadata?.actions?.length" class="message-actions">
                    <el-button
                      v-for="action in msg.metadata.actions"
                      :key="action.type"
                      size="small"
                      :type="getActionType(action.type)"
                      @click="handleAction(action, msg)"
                    >
                      {{ action.label }}
                    </el-button>
                  </div>
                </div>
                <div class="message-time">{{ formatTime(msg.timestamp) }}</div>
              </div>
            </div>

            <!-- 加载中 -->
            <div v-if="loading" class="message-item assistant loading">
              <div class="message-avatar">
                <el-avatar :size="40" :icon="ChatDotRound" class="assistant" />
              </div>
              <div class="message-content">
                <div class="message-bubble">
                  <el-skeleton :rows="2" animated />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 输入区域 -->
        <div class="input-section">
          <div class="input-container">
            <el-input
              v-model="inputMessage"
              type="textarea"
              :rows="2"
              placeholder="输入你的需求，例如：帮我生成一个双人餐..."
              :disabled="loading || !serviceStatus?.isConfigured"
              @keydown.enter.prevent="handleSend"
              resize="none"
            />
            <el-button
              type="primary"
              :icon="Promotion"
              :loading="loading"
              :disabled="!inputMessage.trim() || !serviceStatus?.isConfigured"
              @click="handleSend"
              class="send-btn"
            >
              发送
            </el-button>
          </div>
          <div class="input-hints">
            <el-tag 
              v-for="hint in quickHints" 
              :key="hint"
              size="small"
              effect="plain"
              class="hint-tag"
              @click="inputMessage = hint; handleSend()"
            >
              {{ hint }}
            </el-tag>
          </div>
        </div>
      </div>

      <!-- 右侧：套餐展示区域 -->
      <div class="package-section" v-if="currentPackage">
        <el-card class="package-card" shadow="hover">
          <template #header>
            <div class="package-header">
              <span class="package-title">{{ currentPackage.packageName }}</span>
              <el-tag type="success" effect="dark">
                毛利率 {{ currentPackage.profitRate.toFixed(1) }}%
              </el-tag>
            </div>
          </template>

          <p class="package-description">{{ currentPackage.description }}</p>

          <!-- 产品列表 -->
          <div class="products-list">
            <h4>套餐内容</h4>
            <el-table :data="currentPackage.products" size="small" border>
              <el-table-column prop="productName" label="产品" min-width="120" />
              <el-table-column prop="quantity" label="数量" width="60" align="center" />
              <el-table-column prop="unitCost" label="成本" width="80" align="right">
                <template #default="{ row }">
                  ¥{{ row.unitCost.toFixed(2) }}
                </template>
              </el-table-column>
            </el-table>
          </div>

          <!-- 成本分析 -->
          <div class="cost-analysis">
            <div class="cost-item">
              <span class="label">总成本</span>
              <span class="value">¥{{ currentPackage.totalCost.toFixed(2) }}</span>
            </div>
            <div class="cost-item highlight">
              <span class="label">建议售价</span>
              <span class="value">¥{{ currentPackage.suggestedPrice.toFixed(2) }}</span>
            </div>
            <div class="cost-item profit">
              <span class="label">预计毛利</span>
              <span class="value">¥{{ (currentPackage.suggestedPrice - currentPackage.totalCost).toFixed(2) }}</span>
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="package-actions">
            <el-button type="primary" :icon="Plus" @click="saveToDouyin">
              保存到抖音套餐
            </el-button>
            <el-button :icon="Download" @click="exportPackage">
              导出方案
            </el-button>
          </div>
        </el-card>

        <!-- 历史生成记录 -->
        <el-card v-if="generatedPackages.length > 1" class="history-card" shadow="never">
          <template #header>
            <span>本次对话生成的方案</span>
          </template>
          <el-timeline>
            <el-timeline-item
              v-for="(pkg, index) in generatedPackages.slice().reverse()"
              :key="index"
              :type="index === 0 ? 'primary' : ''"
            >
              <div 
                class="history-item"
                :class="{ active: pkg === currentPackage }"
                @click="currentPackage = pkg"
              >
                <span class="history-name">{{ pkg.packageName }}</span>
                <el-tag size="small" type="success">
                  {{ pkg.profitRate.toFixed(1) }}%
                </el-tag>
              </div>
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  ArrowLeft,
  ChatDotRound,
  UserFilled,
  Promotion,
  Plus,
  Download,
  RefreshRight,
  CircleCheck,
  CircleClose
} from '@element-plus/icons-vue'
import { aiApi, chatAIApi, type ChatMessage, type AIRecommendation } from '@/api/backend'
import type { AIServiceStatus } from '@/types/ai'

const router = useRouter()

// 状态
const sessionId = ref<string>('')
const messages = ref<ChatMessage[]>([])
const inputMessage = ref('')
const loading = ref(false)
const serviceStatus = ref<AIServiceStatus | null>(null)
const currentPackage = ref<AIRecommendation | null>(null)
const generatedPackages = ref<AIRecommendation[]>([])
const chatContainerRef = ref<HTMLElement>()

// 快捷提示
const quickHints = [
  '帮我生成一个双人餐',
  '最近什么卖得最好',
  '20元左右的套餐',
  '适合学生的套餐'
]

// 页面加载
onMounted(async () => {
  await fetchServiceStatus()
  if (serviceStatus.value?.isConfigured) {
    await initSession()
  }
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

// 初始化会话
const initSession = async () => {
  try {
    const response = await chatAIApi.createSession()
    if (response.code === 200) {
      sessionId.value = response.data.sessionId
    }
  } catch (e) {
    console.error('创建会话失败:', e)
    ElMessage.error('创建对话会话失败')
  }
}

// 发送消息
const handleSend = async () => {
  const message = inputMessage.value.trim()
  if (!message || loading.value || !sessionId.value) return

  // 添加用户消息
  const userMessage: ChatMessage = {
    id: Date.now().toString(),
    role: 'user',
    content: message,
    timestamp: new Date()
  }
  messages.value.push(userMessage)
  inputMessage.value = ''
  loading.value = true

  // 滚动到底部
  await nextTick()
  scrollToBottom()

  try {
    const response = await chatAIApi.sendMessage(sessionId.value, message)
    if (response.code === 200) {
      messages.value.push(response.data.message)
      
      // 如果有生成的套餐，更新当前套餐
      if (response.data.package) {
        currentPackage.value = response.data.package
        generatedPackages.value.push(response.data.package)
      }
    }
  } catch (e: any) {
    console.error('发送消息失败:', e)
    ElMessage.error(e.message || '发送消息失败')
    
    // 添加错误消息
    messages.value.push({
      id: Date.now().toString(),
      role: 'assistant',
      content: '抱歉，处理消息时出错了。请稍后再试。',
      timestamp: new Date()
    })
  } finally {
    loading.value = false
    await nextTick()
    scrollToBottom()
  }
}

// 处理快捷操作
const handleAction = (action: { type: string; label: string }, message: ChatMessage) => {
  switch (action.type) {
    case 'save':
    case 'saveToDouyin':
      saveToDouyin()
      break
    case 'regenerate':
    case 'generateAnother':
      inputMessage.value = '重新生成一个'
      handleSend()
      break
    case 'refine':
      inputMessage.value = '调整一下：'
      break
  }
}

// 获取操作按钮类型
const getActionType = (type: string) => {
  const typeMap: Record<string, string> = {
    save: 'primary',
    saveToDouyin: 'primary',
    regenerate: 'default',
    generateAnother: 'default',
    refine: 'info'
  }
  return typeMap[type] || 'default'
}

// 保存到抖音套餐
const saveToDouyin = () => {
  if (!currentPackage.value) return

  const packageData = {
    name: currentPackage.value.packageName,
    salePrice: currentPackage.value.suggestedPrice,
    linkedProducts: currentPackage.value.products.map(p => ({
      productId: p.productId,
      productName: p.productName,
      quantity: p.quantity,
      unitCost: p.unitCost
    }))
  }

  router.push({
    name: 'douyin',
    query: { aiPackage: JSON.stringify(packageData) }
  })
}

// 导出套餐
const exportPackage = () => {
  if (!currentPackage.value) return

  const data = {
    套餐名称: currentPackage.value.packageName,
    套餐描述: currentPackage.value.description,
    总成本: currentPackage.value.totalCost,
    建议售价: currentPackage.value.suggestedPrice,
    毛利率: currentPackage.value.profitRate + '%',
    产品列表: currentPackage.value.products,
    搭配理由: currentPackage.value.reasoning
  }

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `AI套餐_${currentPackage.value.packageName}_${Date.now()}.json`
  link.click()
  URL.revokeObjectURL(url)

  ElMessage.success('套餐方案已导出')
}

// 开始新对话
const startNewChat = async () => {
  messages.value = []
  currentPackage.value = null
  generatedPackages.value = []
  await initSession()
  ElMessage.success('已开始新对话')
}

// 返回上一页
const goBack = () => {
  router.back()
}

// 格式化消息内容（支持Markdown简单格式）
const formatMessage = (content: string) => {
  return content
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>')
}

// 格式化时间
const formatTime = (timestamp: Date | string) => {
  const date = new Date(timestamp)
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

// 滚动到底部
const scrollToBottom = () => {
  if (chatContainerRef.value) {
    chatContainerRef.value.scrollTop = chatContainerRef.value.scrollHeight
  }
}

// 监听消息变化，自动滚动
watch(messages, () => {
  nextTick(() => scrollToBottom())
}, { deep: true })
</script>

<style scoped lang="scss">
.chat-ai-package-view {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);

  .header-left {
    display: flex;
    align-items: center;
    gap: 16px;

    .page-title {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 8px;

      .title-icon {
        color: #409EFF;
        font-size: 24px;
      }
    }
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 12px;
  }
}

.main-content {
  flex: 1;
  display: flex;
  overflow: hidden;
  padding: 20px;
  gap: 20px;
}

// 聊天区域
.chat-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.08);
  overflow: hidden;
}

.chat-container {
  flex: 1;
  overflow-y: auto;
  padding: 20px;

  .welcome-message {
    text-align: center;
    padding: 60px 20px;

    .welcome-icon {
      font-size: 64px;
      margin-bottom: 20px;
    }

    h3 {
      font-size: 24px;
      margin-bottom: 16px;
      color: #303133;
    }

    p {
      color: #606266;
      margin-bottom: 20px;
    }

    .feature-tags {
      display: flex;
      justify-content: center;
      gap: 12px;
      margin-bottom: 30px;
      flex-wrap: wrap;
    }

    .hint {
      color: #909399;
      font-size: 14px;
    }
  }
}

.message-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.message-item {
  display: flex;
  gap: 12px;

  &.user {
    flex-direction: row-reverse;

    .message-content {
      align-items: flex-end;
    }

    .message-bubble {
      background: #409EFF;
      color: #fff;
      border-radius: 16px 16px 4px 16px;
    }
  }

  &.assistant {
    .message-bubble {
      background: #f5f7fa;
      border: 1px solid #e4e7ed;
      border-radius: 16px 16px 16px 4px;
    }

    .message-avatar .el-avatar {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }
  }

  &.loading {
    .message-bubble {
      min-width: 200px;
    }
  }
}

.message-avatar {
  flex-shrink: 0;

  .el-avatar {
    background: #c0c4cc;
  }
}

.message-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 70%;
}

.message-bubble {
  padding: 12px 16px;
  font-size: 14px;
  line-height: 1.6;

  :deep(strong) {
    font-weight: 600;
  }
}

.message-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  flex-wrap: wrap;
}

.message-time {
  font-size: 12px;
  color: #909399;
  padding: 0 4px;
}

// 输入区域
.input-section {
  padding: 16px 20px;
  border-top: 1px solid #e4e7ed;
  background: #fafafa;
}

.input-container {
  display: flex;
  gap: 12px;

  .el-textarea {
    flex: 1;

    :deep(.el-textarea__inner) {
      border-radius: 8px;
      resize: none;
    }
  }

  .send-btn {
    align-self: flex-end;
    height: 52px;
    padding: 0 24px;
  }
}

.input-hints {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  flex-wrap: wrap;

  .hint-tag {
    cursor: pointer;
    transition: all 0.3s;

    &:hover {
      background: #409EFF;
      color: #fff;
    }
  }
}

// 套餐展示区域
.package-section {
  width: 400px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
}

.package-card {
  .package-header {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .package-title {
      font-weight: 600;
      font-size: 16px;
    }
  }

  .package-description {
    color: #606266;
    font-size: 14px;
    margin-bottom: 16px;
    line-height: 1.6;
  }

  .products-list {
    margin-bottom: 16px;

    h4 {
      font-size: 14px;
      margin-bottom: 12px;
      color: #303133;
    }
  }

  .cost-analysis {
    display: flex;
    gap: 12px;
    margin-bottom: 16px;

    .cost-item {
      flex: 1;
      text-align: center;
      padding: 12px;
      background: #f5f7fa;
      border-radius: 8px;

      &.highlight {
        background: #ecf5ff;
        .value {
          color: #409EFF;
        }
      }

      &.profit {
        background: #f0f9eb;
        .value {
          color: #67C23A;
        }
      }

      .label {
        display: block;
        font-size: 12px;
        color: #909399;
        margin-bottom: 4px;
      }

      .value {
        font-size: 18px;
        font-weight: 600;
        color: #303133;
      }
    }
  }

  .package-actions {
    display: flex;
    gap: 12px;

    .el-button {
      flex: 1;
    }
  }
}

.history-card {
  .history-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.3s;

    &:hover,
    &.active {
      background: #ecf5ff;
    }

    .history-name {
      font-size: 13px;
      color: #303133;
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      margin-right: 8px;
    }
  }
}

// 响应式
@media (max-width: 992px) {
  .main-content {
    flex-direction: column;
  }

  .package-section {
    width: 100%;
    max-height: 400px;
  }
}
</style>
