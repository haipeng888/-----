<template>
  <div class="app-container">
    <!-- 登录页面：独立显示，不包含侧边栏和顶部导航 -->
    <template v-if="isLoginPage">
      <router-view />
    </template>
    
    <!-- 其他页面：显示完整布局 -->
    <template v-else>
      <!-- 移动端遮罩层 -->
      <div 
        v-if="isMobile && !isCollapse" 
        class="mobile-overlay"
        @click="toggleCollapse"
      ></div>
      
      <el-container>
        <el-aside 
          :width="isCollapse ? (isMobile ? '0px' : '64px') : (isMobile ? '280px' : '240px')" 
          class="sidebar" 
          :class="{ 'is-collapse': isCollapse, 'is-mobile': isMobile }"
        >
          <div class="logo">
            <div class="logo-icon">
              <el-icon size="28"><TrendCharts /></el-icon>
            </div>
            <div class="logo-text" v-show="!isCollapse">
              <h2>不老基</h2>
              <span class="logo-subtitle">Profit Calculator</span>
            </div>
          </div>
          <el-menu
            :default-active="$route.path"
            router
            class="sidebar-menu"
            :collapse="isCollapse"
            :collapse-transition="true"
          >
            <el-menu-item index="/">
              <el-icon><HomeFilled /></el-icon>
              <span>首页概览</span>
            </el-menu-item>
            <el-menu-item index="/materials">
              <el-icon><Box /></el-icon>
              <span>原料档案</span>
            </el-menu-item>
            <el-menu-item index="/products">
              <el-icon><Food /></el-icon>
              <span>产品配方</span>
            </el-menu-item>
            <el-menu-item index="/calculator">
              <el-icon><Cpu /></el-icon>
              <span>毛利测算</span>
            </el-menu-item>
            <el-menu-item index="/ai-package">
              <el-icon><StarFilled /></el-icon>
              <span>AI智能套餐</span>
            </el-menu-item>
            <el-menu-item index="/douyin">
              <el-icon><VideoPlay /></el-icon>
              <span>抖音团购</span>
            </el-menu-item>
            <el-menu-item index="/logs">
              <el-icon><Document /></el-icon>
              <span>操作日志</span>
            </el-menu-item>
            <el-menu-item index="/settings">
              <el-icon><Setting /></el-icon>
              <span>系统设置</span>
            </el-menu-item>
          </el-menu>
          <div class="sidebar-footer">
            <div class="collapse-btn" @click="toggleCollapse">
              <el-icon>
                <component :is="isCollapse ? 'Expand' : 'Fold'" />
              </el-icon>
              <span v-show="!isCollapse" class="collapse-text">收起菜单</span>
            </div>
            <div class="version" v-show="!isCollapse">v1.0.0</div>
          </div>
        </el-aside>
        <el-container>
          <el-header class="header" :class="{ 'is-mobile': isMobile }">
            <div class="header-left">
              <!-- 移动端菜单按钮 -->
              <el-button 
                v-if="isMobile"
                class="mobile-menu-btn"
                text
                @click="toggleCollapse"
              >
                <el-icon size="24"><Menu /></el-icon>
              </el-button>
              <el-breadcrumb separator="/" v-if="!isMobile">
                <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
                <el-breadcrumb-item>{{ $route.meta.title || '毛利测算工具' }}</el-breadcrumb-item>
              </el-breadcrumb>
              <span v-else class="mobile-page-title">{{ $route.meta.title || '毛利测算工具' }}</span>
            </div>
            <div class="header-right">
              <el-tooltip content="帮助文档" placement="bottom">
                <el-button circle class="header-btn" @click="showHelp">
                  <el-icon><QuestionFilled /></el-icon>
                </el-button>
              </el-tooltip>
              <el-tooltip content="通知" placement="bottom">
                <el-button circle class="header-btn">
                  <el-icon><Bell /></el-icon>
                  <span class="notification-dot"></span>
                </el-button>
              </el-tooltip>
              <el-dropdown @command="handleUserCommand">
                <div class="user-info">
                  <el-avatar :size="32" class="user-avatar">
                    <el-icon><UserFilled /></el-icon>
                  </el-avatar>
                  <span class="user-name">{{ authStore.username || '管理员' }}</span>
                  <el-icon><ArrowDown /></el-icon>
                </div>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="profile">个人设置</el-dropdown-item>
                    <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </el-header>
          <el-main class="main-content">
            <router-view v-slot="{ Component }">
              <transition name="fade" mode="out-in">
                <component :is="Component" @show-help="showHelp" />
              </transition>
            </router-view>
          </el-main>
        </el-container>
      </el-container>
      
      <!-- 帮助文档弹窗 -->
      <HelpDialog v-model="helpVisible" :page-key="currentPageKey" />
    </template>
  </div>
</template>

<script setup lang="ts">
import {
  HomeFilled,
  Box,
  Food,
  Setting,
  Document,
  VideoPlay,
  TrendCharts,
  Cpu,
  QuestionFilled,
  Bell,
  UserFilled,
  ArrowDown,
  Expand,
  Fold,
  Menu,
  StarFilled
} from '@element-plus/icons-vue'
import { onMounted, ref, onUnmounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useMaterialsStore } from '@/stores/materials'
import { useProductsStore } from '@/stores/products'
import { useDouyinStore } from '@/stores/douyin'
import { useCalculationsStore } from '@/stores/calculations'
import { useAuthStore } from '@/stores/auth'
import HelpDialog from '@/components/HelpDialog.vue'

const route = useRoute()
const router = useRouter()
const materialsStore = useMaterialsStore()
const productsStore = useProductsStore()
const douyinStore = useDouyinStore()
const calculationsStore = useCalculationsStore()
const authStore = useAuthStore()

const USE_BACKEND = import.meta.env.VITE_USE_BACKEND === 'true'

// 侧边栏折叠状态
const isCollapse = ref(false)

// 帮助文档弹窗状态
const helpVisible = ref(false)

// 当前页面key
const currentPageKey = computed(() => {
  const pathMap: Record<string, string> = {
    '/': 'home',
    '/materials': 'materials',
    '/products': 'products',
    '/calculator': 'calculator',
    '/ai-package': 'ai-package',
    '/douyin': 'douyin',
    '/logs': 'logs',
    '/settings': 'settings'
  }
  return pathMap[route.path] || 'home'
})

// 是否为登录页面
const isLoginPage = computed(() => {
  return route.path === '/login'
})

// 显示帮助文档
const showHelp = () => {
  helpVisible.value = true
}

// 处理用户下拉菜单命令
const handleUserCommand = (command: string) => {
  if (command === 'logout') {
    ElMessageBox.confirm(
      '确定要退出登录吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    ).then(() => {
      authStore.logout()
      ElMessage.success('已退出登录')
      router.push('/login')
    }).catch(() => {
      // 取消退出
    })
  } else if (command === 'profile') {
    // 个人设置功能，可以后续扩展
    ElMessage.info('个人设置功能开发中')
  }
}

// 移动端检测
const isMobile = ref(false)
const checkMobile = () => {
  isMobile.value = window.innerWidth <= 768
  // 在移动端默认折叠侧边栏
  if (isMobile.value && !isCollapse.value) {
    isCollapse.value = true
  }
}

// 切换折叠状态
const toggleCollapse = () => {
  isCollapse.value = !isCollapse.value
}

// 监听窗口大小变化
let resizeTimer: number | null = null
const handleResize = () => {
  if (resizeTimer) {
    clearTimeout(resizeTimer)
  }
  resizeTimer = window.setTimeout(() => {
    checkMobile()
  }, 100)
}

onMounted(async () => {
  // 初始化移动端检测
  checkMobile()
  window.addEventListener('resize', handleResize)
  
  if (USE_BACKEND) {
    console.log('🚀 后端模式：开始加载数据...')
    
    try {
      await Promise.all([
        materialsStore.fetchMaterials(),
        productsStore.fetchProducts(),
        douyinStore.fetchPackages(),
        calculationsStore.fetchRecords()
      ])
      
      console.log('✅ 所有数据加载完成')
    } catch (error) {
      console.error('❌ 数据加载失败:', error)
    }
  } else {
    console.log('💾 本地模式：初始化示例数据...')
    // @ts-ignore
    materialsStore.initSampleData()
    // @ts-ignore
    productsStore.initSampleData()
    // @ts-ignore
    douyinStore.initSampleData()
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  if (resizeTimer) {
    clearTimeout(resizeTimer)
  }
})
</script>

<style>
/* 全局样式 - 现代 SaaS 风格 */
:root {
  /* 主色调 - 品牌蓝 */
  --primary: #2563eb;
  --primary-hover: #1d4ed8;
  --primary-light: #dbeafe;
  --primary-lighter: #eff6ff;
  
  /* 辅助色 */
  --secondary: #64748b;
  --secondary-light: #f1f5f9;
  
  /* 功能色 */
  --success: #10b981;
  --success-light: #d1fae5;
  --success-bg: #ecfdf5;
  --warning: #f59e0b;
  --warning-light: #fef3c7;
  --warning-bg: #fffbeb;
  --danger: #ef4444;
  --danger-light: #fee2e2;
  --danger-bg: #fef2f2;
  --info: #3b82f6;
  --info-light: #dbeafe;
  --info-bg: #eff6ff;
  
  /* 中性色 - Slate */
  --slate-50: #f8fafc;
  --slate-100: #f1f5f9;
  --slate-200: #e2e8f0;
  --slate-300: #cbd5e1;
  --slate-400: #94a3b8;
  --slate-500: #64748b;
  --slate-600: #475569;
  --slate-700: #334155;
  --slate-800: #1e293b;
  --slate-900: #0f172a;
  
  /* 侧边栏 */
  --sidebar-bg: #ffffff;
  --sidebar-text: #64748b;
  --sidebar-active: #eff6ff;
  --sidebar-active-text: #2563eb;
  --sidebar-hover: #f8fafc;
  --sidebar-border: #e2e8f0;
  
  /* 阴影 */
  --shadow-xs: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --shadow-sm: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1);
  --shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
  --shadow-md: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
  
  /* 圆角 */
  --radius-sm: 6px;
  --radius: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-full: 9999px;
}

* {
  box-sizing: border-box;
}

html, body, #app {
  height: 100%;
  margin: 0;
  padding: 0;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: var(--slate-800);
}

.app-container {
  height: 100vh;
  width: 100%;
  background: var(--slate-50);
}

.app-container :deep(.el-container) {
  height: 100%;
}

/* 侧边栏 - 现代风格 */
.sidebar {
  background: var(--sidebar-bg);
  color: var(--sidebar-text);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--sidebar-border);
  box-shadow: var(--shadow-sm);
}

.logo {
  height: 72px;
  display: flex;
  align-items: center;
  padding: 0 20px;
  background: var(--sidebar-bg);
  border-bottom: 1px solid var(--sidebar-border);
  flex-shrink: 0;
  gap: 12px;
}

.logo-icon {
  width: 44px;
  height: 44px;
  background: linear-gradient(135deg, var(--primary) 0%, #3b82f6 100%);
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: var(--shadow-sm);
}

.logo-text {
  display: flex;
  flex-direction: column;
}

.logo h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--slate-800);
  line-height: 1.3;
}

.logo-subtitle {
  font-size: 11px;
  color: var(--slate-400);
  font-weight: 500;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.sidebar-menu {
  border-right: none;
  background: transparent !important;
  flex: 1;
  min-height: calc(100vh - 120px);
  padding: 12px 0;
}

.sidebar-menu :deep(.el-menu-item) {
  height: 48px;
  line-height: 48px;
  margin: 4px 12px;
  border-radius: var(--radius);
  color: var(--sidebar-text);
  transition: all 0.2s ease;
  padding: 0 16px !important;
  font-weight: 500;
}

.sidebar-menu :deep(.el-menu-item:hover) {
  background: var(--sidebar-hover) !important;
  color: var(--slate-700);
}

.sidebar-menu :deep(.el-menu-item.is-active) {
  background: var(--sidebar-active) !important;
  color: var(--sidebar-active-text);
  font-weight: 600;
}

.sidebar-menu :deep(.el-menu-item.is-active)::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 24px;
  background: var(--primary);
  border-radius: 0 3px 3px 0;
}

.sidebar-menu :deep(.el-menu-item .el-icon) {
  font-size: 20px;
  margin-right: 12px;
  color: inherit;
  transition: color 0.2s ease;
}

/* 调试菜单项样式 */
.debug-menu-item {
  position: relative;
}

.debug-menu-item::after {
  content: 'DEV';
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 10px;
  padding: 2px 6px;
  background: #e6a23c;
  color: white;
  border-radius: 4px;
  font-weight: 600;
}

.sidebar.is-collapse .debug-menu-item::after {
  display: none;
}

.sidebar-footer {
  padding: 16px 20px;
  border-top: 1px solid var(--sidebar-border);
  text-align: center;
}

.version {
  font-size: 12px;
  color: var(--slate-400);
  font-weight: 500;
}

/* 折叠按钮 */
.collapse-btn {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--slate-500);
  background: var(--slate-100);
  border-radius: var(--radius);
  margin: 0 12px 12px 12px;
  transition: all 0.2s ease;
  gap: 6px;
  border: 1px solid var(--slate-200);
}

.collapse-btn:hover {
  background: var(--primary-light);
  color: var(--primary);
  border-color: var(--primary-light);
}

.collapse-text {
  font-size: 13px;
  font-weight: 500;
}

/* 折叠状态下的收起按钮 */
.sidebar.is-collapse .collapse-btn {
  margin: 0 auto 12px auto;
  width: 36px;
  height: 36px;
  min-width: 36px;
  min-height: 36px;
  border-radius: var(--radius);
  align-self: center;
  padding: 0;
}

.sidebar.is-collapse .collapse-btn .el-icon {
  font-size: 16px;
  margin: 0;
}

/* 折叠状态下的侧边栏 */
.sidebar.is-collapse .logo {
  justify-content: center;
  padding: 0;
}

.sidebar.is-collapse .sidebar-menu :deep(.el-menu-item) {
  margin: 4px 8px;
  padding: 0 12px !important;
}

.sidebar.is-collapse .sidebar-menu :deep(.el-menu-item .el-icon) {
  margin-right: 0;
}

.sidebar.is-collapse .sidebar-footer {
  padding: 16px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* 顶部导航 - 现代风格 */
.header {
  background: #ffffff;
  border-bottom: 1px solid var(--slate-200);
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 72px;
  padding: 0 24px;
  box-shadow: var(--shadow-xs);
}

.header-left {
  display: flex;
  align-items: center;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.header-btn {
  width: 40px;
  height: 40px;
  border: none;
  background: var(--slate-100);
  color: var(--slate-600);
  transition: all 0.2s ease;
  position: relative;
}

.header-btn:hover {
  background: var(--slate-200);
  color: var(--slate-800);
}

.notification-dot {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 8px;
  height: 8px;
  background: var(--danger);
  border-radius: 50%;
  border: 2px solid white;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 6px 12px;
  border-radius: var(--radius);
  transition: background 0.2s ease;
}

.user-info:hover {
  background: var(--slate-100);
}

.user-avatar {
  background: linear-gradient(135deg, var(--primary) 0%, #3b82f6 100%);
}

.user-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--slate-700);
}

/* 主内容区 */
.main-content {
  background: var(--slate-50);
  padding: 24px;
  overflow-y: auto;
  height: calc(100vh - 72px);
}

/* 页面切换动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.fade-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* 全局卡片样式 - 现代风格 */
:deep(.el-card) {
  border-radius: var(--radius-md);
  border: 1px solid var(--slate-200);
  box-shadow: var(--shadow-sm);
  background: #ffffff;
  transition: box-shadow 0.2s ease;
}

:deep(.el-card:hover) {
  box-shadow: var(--shadow);
}

:deep(.el-card__header) {
  border-bottom: 1px solid var(--slate-200);
  padding: 20px 24px;
  font-weight: 600;
  color: var(--slate-800);
}

/* 按钮样式 - 现代风格 */
:deep(.el-button) {
  border-radius: var(--radius);
  font-weight: 500;
  transition: all 0.2s ease;
}

:deep(.el-button--primary) {
  background: var(--primary);
  border-color: var(--primary);
  box-shadow: 0 1px 2px 0 rgba(37, 99, 235, 0.2);
}

:deep(.el-button--primary:hover) {
  background: var(--primary-hover);
  border-color: var(--primary-hover);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
}

:deep(.el-button--success) {
  background: var(--success);
  border-color: var(--success);
  box-shadow: 0 1px 2px 0 rgba(16, 185, 129, 0.2);
}

:deep(.el-button--success:hover) {
  background: #059669;
  border-color: #059669;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
}

:deep(.el-button--warning) {
  background: var(--warning);
  border-color: var(--warning);
  box-shadow: 0 1px 2px 0 rgba(245, 158, 11, 0.2);
}

:deep(.el-button--warning:hover) {
  background: #d97706;
  border-color: #d97706;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
}

:deep(.el-button--danger) {
  background: var(--danger);
  border-color: var(--danger);
  box-shadow: 0 1px 2px 0 rgba(239, 68, 68, 0.2);
}

:deep(.el-button--danger:hover) {
  background: #dc2626;
  border-color: #dc2626;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

:deep(.el-button--default) {
  border-color: var(--slate-300);
  color: var(--slate-700);
  background: #ffffff;
}

:deep(.el-button--default:hover) {
  border-color: var(--primary);
  color: var(--primary);
  background: var(--primary-lighter);
}

/* 输入框样式 */
:deep(.el-input__wrapper) {
  border-radius: var(--radius);
  box-shadow: 0 0 0 1px var(--slate-300) inset;
  transition: all 0.2s ease;
}

:deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px var(--primary) inset;
}

:deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px var(--primary) inset, 0 0 0 3px var(--primary-light);
}

/* 表格样式 */
:deep(.el-table) {
  border-radius: var(--radius);
  overflow: hidden;
  border: 1px solid var(--slate-200);
}

:deep(.el-table th.el-table__cell) {
  background: var(--slate-50);
  font-weight: 600;
  color: var(--slate-700);
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 14px 16px;
}

:deep(.el-table td.el-table__cell) {
  color: var(--slate-600);
  padding: 14px 16px;
}

:deep(.el-table--striped .el-table__body tr.el-table__row--striped td.el-table__cell) {
  background: var(--slate-50);
}

:deep(.el-table__row:hover td.el-table__cell) {
  background: var(--primary-lighter) !important;
}

/* 标签样式 */
:deep(.el-tag) {
  border-radius: var(--radius-sm);
  font-weight: 500;
  padding: 0 10px;
  height: 26px;
}

:deep(.el-tag--success) {
  background: var(--success-bg);
  border-color: var(--success-light);
  color: var(--success);
}

:deep(.el-tag--warning) {
  background: var(--warning-bg);
  border-color: var(--warning-light);
  color: var(--warning);
}

:deep(.el-tag--danger) {
  background: var(--danger-bg);
  border-color: var(--danger-light);
  color: var(--danger);
}

:deep(.el-tag--info) {
  background: var(--info-bg);
  border-color: var(--info-light);
  color: var(--info);
}

/* 对话框样式 */
:deep(.el-dialog) {
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-lg);
}

:deep(.el-dialog__header) {
  border-bottom: 1px solid var(--slate-200);
  padding: 20px 24px;
  margin-right: 0;
  background: var(--slate-50);
}

:deep(.el-dialog__title) {
  font-weight: 600;
  color: var(--slate-800);
}

:deep(.el-dialog__body) {
  padding: 24px;
}

:deep(.el-dialog__footer) {
  border-top: 1px solid var(--slate-200);
  padding: 16px 24px;
  background: var(--slate-50);
}

/* 滚动条 */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: var(--slate-300);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: var(--slate-400);
}

/* 移动端遮罩层 */
.mobile-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 999;
  backdrop-filter: blur(2px);
}

/* 移动端菜单按钮 */
.mobile-menu-btn {
  padding: 8px;
  margin-right: 12px;
}

.mobile-page-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--slate-800);
}

/* 移动端侧边栏 */
.sidebar.is-mobile {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  z-index: 1000;
  box-shadow: 4px 0 16px rgba(0, 0, 0, 0.15);
  transition: transform 0.3s ease, width 0.3s ease;
}

.sidebar.is-mobile.is-collapse {
  transform: translateX(-100%);
}

/* 移动端头部 */
.header.is-mobile {
  padding: 0 16px;
  height: 60px;
}

/* 移动端响应式适配 */
@media (max-width: 768px) {
  .main-content {
    padding: 16px;
    height: calc(100vh - 60px);
  }
  
  .header {
    height: 60px;
    padding: 0 16px;
  }
  
  .header-right {
    gap: 8px;
  }
  
  .user-name {
    display: none;
  }
  
  .header-btn {
    width: 36px;
    height: 36px;
  }
  
  .logo {
    height: 60px;
    padding: 0 16px;
  }
  
  .sidebar-menu :deep(.el-menu-item) {
    height: 52px;
    line-height: 52px;
    margin: 2px 8px;
  }
}

/* 小屏手机适配 */
@media (max-width: 480px) {
  .main-content {
    padding: 12px;
  }
  
  .header {
    padding: 0 12px;
  }
  
  .user-info {
    padding: 4px 8px;
  }
}

/* 平板适配 */
@media (min-width: 769px) and (max-width: 1024px) {
  .sidebar {
    width: 200px;
  }
  
  .sidebar.is-collapse {
    width: 64px;
  }
}

/* 分割线 */
:deep(.el-divider) {
  border-color: var(--slate-200);
}

/* 分页样式 */
:deep(.el-pagination) {
  --el-pagination-button-bg-color: #ffffff;
  --el-pagination-hover-color: var(--primary);
}

:deep(.el-pagination .el-pager li) {
  border-radius: var(--radius-sm);
  font-weight: 500;
}

:deep(.el-pagination .el-pager li.active) {
  background: var(--primary);
  color: white;
}

/* 面包屑样式 */
:deep(.el-breadcrumb__item) {
  font-size: 14px;
}

:deep(.el-breadcrumb__inner) {
  color: var(--slate-500);
  font-weight: 500;
}

:deep(.el-breadcrumb__inner.is-link:hover) {
  color: var(--primary);
}

:deep(.el-breadcrumb__item:last-child .el-breadcrumb__inner) {
  color: var(--slate-800);
  font-weight: 600;
}

/* 下拉菜单样式 */
:deep(.el-dropdown-menu) {
  border-radius: var(--radius);
  box-shadow: var(--shadow-md);
  border: 1px solid var(--slate-200);
  padding: 6px;
}

:deep(.el-dropdown-menu__item) {
  border-radius: var(--radius-sm);
  padding: 8px 12px;
  font-weight: 500;
}

:deep(.el-dropdown-menu__item:hover) {
  background: var(--primary-lighter);
  color: var(--primary);
}

/* 统计数字样式 */
:deep(.el-statistic__content) {
  font-weight: 700;
  color: var(--slate-800);
}

:deep(.el-statistic__title) {
  color: var(--slate-500);
  font-size: 13px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* 空状态样式 */
:deep(.el-empty__description) {
  color: var(--slate-500);
  font-weight: 500;
}

/* 表单样式 */
:deep(.el-form-item__label) {
  font-weight: 500;
  color: var(--slate-700);
}

/* 时间线样式 */
:deep(.el-timeline-item__node) {
  background: var(--primary);
}

:deep(.el-timeline-item__timestamp) {
  color: var(--slate-500);
  font-weight: 500;
}

/* 警告提示样式 */
:deep(.el-alert) {
  border-radius: var(--radius);
}

:deep(.el-alert--success) {
  background: var(--success-bg);
  border-color: var(--success-light);
}

:deep(.el-alert--warning) {
  background: var(--warning-bg);
  border-color: var(--warning-light);
}

:deep(.el-alert--error) {
  background: var(--danger-bg);
  border-color: var(--danger-light);
}

:deep(.el-alert--info) {
  background: var(--info-bg);
  border-color: var(--info-light);
}

/* 描述列表样式 */
:deep(.el-descriptions__cell) {
  padding: 16px !important;
}

:deep(.el-descriptions__label) {
  font-weight: 600;
  color: var(--slate-700);
  background: var(--slate-50);
}

:deep(.el-descriptions__content) {
  color: var(--slate-600);
}

/* 上传组件样式 */
:deep(.el-upload-dragger) {
  border-radius: var(--radius-md);
  border: 2px dashed var(--slate-300);
  background: var(--slate-50);
  transition: all 0.2s ease;
}

:deep(.el-upload-dragger:hover) {
  border-color: var(--primary);
  background: var(--primary-lighter);
}

/* 滑块样式 */
:deep(.el-slider__runway) {
  background: var(--slate-200);
}

:deep(.el-slider__bar) {
  background: var(--primary);
}

:deep(.el-slider__button) {
  border-color: var(--primary);
  background: #ffffff;
  box-shadow: var(--shadow-sm);
}

/* 单选按钮组样式 */
:deep(.el-radio-button__inner) {
  font-weight: 500;
}

:deep(.el-radio-button__orig-radio:checked + .el-radio-button__inner) {
  background: var(--primary);
  border-color: var(--primary);
  box-shadow: -1px 0 0 0 var(--primary);
}

/* 复选框样式 */
:deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
  background: var(--primary);
  border-color: var(--primary);
}

:deep(.el-checkbox__input.is-checked + .el-checkbox__label) {
  color: var(--primary);
}

/* 选择器样式 */
:deep(.el-select-dropdown__item) {
  font-weight: 500;
}

:deep(.el-select-dropdown__item.selected) {
  color: var(--primary);
  font-weight: 600;
}

/* 数字输入框样式 */
:deep(.el-input-number__decrease),
:deep(.el-input-number__increase) {
  background: var(--slate-100);
  border-color: var(--slate-300);
  color: var(--slate-600);
}

:deep(.el-input-number__decrease:hover),
:deep(.el-input-number__increase:hover) {
  color: var(--primary);
}

/* 文本域样式 */
:deep(.el-textarea__inner) {
  border-radius: var(--radius);
  border-color: var(--slate-300);
}

:deep(.el-textarea__inner:focus) {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-light);
}

/* 步骤条样式 */
:deep(.el-step__head.is-process) {
  color: var(--primary);
  border-color: var(--primary);
}

:deep(.el-step__title.is-process) {
  color: var(--primary);
  font-weight: 600;
}

/* 进度条样式 */
:deep(.el-progress-bar__outer) {
  background: var(--slate-200);
  border-radius: var(--radius-full);
}

:deep(.el-progress-bar__inner) {
  border-radius: var(--radius-full);
}

/* 徽章样式 */
:deep(.el-badge__content) {
  background: var(--danger);
  border: none;
  font-weight: 600;
}

/* 工具提示样式 */
:deep(.el-tooltip__popper) {
  border-radius: var(--radius);
  font-weight: 500;
}
</style>
