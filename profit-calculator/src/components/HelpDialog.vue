<template>
  <el-dialog v-model="visible" title="帮助文档" width="900px" class="help-dialog" destroy-on-close>
    <div class="help-container">
      <!-- 桌面端：左侧导航 -->
      <div class="help-sidebar desktop-only">
        <div class="sidebar-header">
          <el-icon>
            <Reading />
          </el-icon>
          <span>功能导航</span>
        </div>
        <div class="sidebar-menu">
          <div v-for="item in menuItems" :key="item.key" class="menu-item" :class="{ active: currentKey === item.key }"
            @click="switchPage(item.key)">
            <el-icon>
              <component :is="item.icon" />
            </el-icon>
            <span>{{ item.label }}</span>
          </div>
        </div>
      </div>

      <!-- 移动端：顶部导航卡片 -->
      <div class="mobile-header mobile-only">
        <div class="mobile-title">选择功能模块</div>
        <div class="mobile-nav-scroll">
          <div v-for="item in menuItems" :key="item.key" class="mobile-nav-item"
            :class="{ active: currentKey === item.key }" @click="switchPage(item.key)">
            <div class="nav-icon-box">
              <el-icon v-if="item.key === 'home'">
                <HomeFilled />
              </el-icon>
              <el-icon v-else-if="item.key === 'materials'">
                <Box />
              </el-icon>
              <el-icon v-else-if="item.key === 'products'">
                <Food />
              </el-icon>
              <el-icon v-else-if="item.key === 'calculator'">
                <Cpu />
              </el-icon>
              <el-icon v-else-if="item.key === 'ai-package'">
                <StarFilled />
              </el-icon>
              <el-icon v-else-if="item.key === 'douyin'">
                <VideoPlay />
              </el-icon>
              <el-icon v-else-if="item.key === 'logs'">
                <Document />
              </el-icon>
              <el-icon v-else-if="item.key === 'settings'">
                <Setting />
              </el-icon>
            </div>
            <span class="nav-text">{{ item.label }}</span>
          </div>
        </div>
      </div>

      <!-- 右侧内容区 -->
      <div class="help-main">
        <div class="main-header">
          <h2>{{ currentHelpTitle }}</h2>
        </div>
        <div class="main-content">
          <!-- 桌面端内容 -->
          <div class="desktop-content desktop-only">
            <div v-for="(section, index) in currentHelpContent" :key="index" class="section-box">
              <h3 v-if="section.title" class="section-title">
                <el-icon v-if="section.icon">
                  <component :is="section.icon" />
                </el-icon>
                {{ section.title }}
              </h3>
              <p v-if="section.description" class="section-desc">{{ section.description }}</p>
              <ul v-if="section.items" class="item-list">
                <li v-for="(item, i) in section.items" :key="i" class="list-item">
                  <span v-if="item.label" class="item-tag">{{ item.label }}</span>
                  <span class="item-detail">{{ item.text }}</span>
                </li>
              </ul>
              <div v-if="section.tips" class="tips-alert">
                <el-icon>
                  <InfoFilled />
                </el-icon>
                <span>{{ section.tips }}</span>
              </div>
            </div>
          </div>

          <!-- 移动端内容 -->
          <div class="mobile-content mobile-only">
            <div v-for="(section, index) in currentHelpContent" :key="index" class="mobile-box">
              <div v-if="section.title" class="mobile-box-card">
                <div class="box-title">{{ section.title }}</div>
                <div class="box-body">
                  <p v-if="section.description" class="box-desc">{{ section.description }}</p>
                  <div v-if="section.items" class="box-items">
                    <div v-for="(item, i) in section.items" :key="i" class="box-item">
                      <span v-if="item.label" class="box-label">{{ item.label }}</span>
                      <span class="box-text">{{ item.text }}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div v-if="section.tips" class="box-tips">
                <el-icon>
                  <InfoFilled />
                </el-icon>
                <span>{{ section.tips }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <template #footer>
      <el-button type="primary" @click="visible = false">我知道了</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  InfoFilled,
  Reading,
  HomeFilled,
  Box,
  Food,
  Cpu,
  StarFilled,
  VideoPlay,
  Document,
  Setting
} from '@element-plus/icons-vue'
import type { HelpSection } from '@/types/help'

interface Props {
  modelValue: boolean
  pageKey: string
}

const props = defineProps<Props>()
const emit = defineEmits(['update:modelValue'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const currentKey = ref(props.pageKey)

watch(() => props.pageKey, (newKey) => {
  currentKey.value = newKey
})

const switchPage = (key: string) => {
  currentKey.value = key
}

const menuItems = [
  { key: 'home', label: '首页概览', icon: 'HomeFilled' },
  { key: 'materials', label: '原料档案', icon: 'Box' },
  { key: 'products', label: '产品配方', icon: 'Food' },
  { key: 'calculator', label: '毛利测算', icon: 'Cpu' },
  { key: 'ai-package', label: 'AI智能套餐', icon: 'StarFilled' },
  { key: 'douyin', label: '抖音团购', icon: 'VideoPlay' },
  { key: 'logs', label: '操作日志', icon: 'Document' },
  { key: 'settings', label: '系统设置', icon: 'Setting' }
]

const helpDocs: Record<string, { title: string; sections: HelpSection[] }> = {
  home: {
    title: '首页概览',
    sections: [
      {
        title: '页面功能',
        icon: 'HomeFilled',
        description: '首页是系统的仪表盘，展示关键业务数据和快捷操作入口，帮助您快速了解业务状况。'
      },
      {
        title: '统计卡片',
        icon: 'TrendCharts',
        items: [
          { label: '原料种类', text: '显示系统中已录入的原料总数，点击可快速跳转到原料档案页面' },
          { label: '产品配方', text: '显示已配置的产品配方数量，点击可查看产品配方详情' },
          { label: '平均毛利率', text: '基于历史测算记录计算的平均毛利率，反映整体盈利水平' }
        ]
      },
      {
        title: '快捷入口',
        icon: 'MagicStick',
        description: '提供常用功能的快速访问，包括：',
        items: [
          { text: '原料档案 - 管理原料信息和价格' },
          { text: '产品配方 - 配置产品配方明细' },
          { text: '毛利测算 - 快速测算产品毛利' },
          { text: '抖音团购 - 管理抖音团购套餐' }
        ]
      },
      {
        title: '最近动态',
        icon: 'Clock',
        description: '展示最近的操作记录和测算历史，方便追踪业务变更。'
      },
      {
        tips: '提示：定期查看统计数据，关注毛利率变化趋势，及时调整经营策略。'
      }
    ]
  },
  materials: {
    title: '原料档案',
    sections: [
      {
        title: '功能说明',
        icon: 'Box',
        description: '原料档案用于管理所有原材料的基础信息，是成本计算的基础数据源。'
      },
      {
        title: '核心功能',
        icon: 'Cpu',
        items: [
          { label: '新增原料', text: '点击"新增原料"按钮，填写原料名称、规格、单位、单价等信息' },
          { label: '编辑原料', text: '点击原料行末的编辑按钮，可修改原料信息' },
          { label: '删除原料', text: '删除不再使用的原料，注意：已被产品引用的原料无法删除' },
          { label: '批量导入', text: '支持通过Excel批量导入原料数据，提高效率' },
          { label: '搜索筛选', text: '支持按原料名称、规格等关键词搜索' }
        ]
      },
      {
        title: '字段说明',
        icon: 'Document',
        items: [
          { label: '原料名称', text: '原料的标准名称，建议统一命名规范' },
          { label: '规格', text: '原料的规格型号，如"500g/袋"、"1L/瓶"' },
          { label: '单位', text: '计量单位，如克、千克、升、个等' },
          { label: '单价', text: '原料的采购单价，定期更新确保成本准确' },
          { label: '供应商', text: '可选，记录原料供应商信息' }
        ]
      },
      {
        tips: '提示：建议每月更新一次原料价格，确保成本计算准确。批量导入前请先下载模板。'
      }
    ]
  },
  products: {
    title: '产品配方',
    sections: [
      {
        title: '功能说明',
        icon: 'Food',
        description: '产品配方用于定义每个产品的原料组成和用量，是毛利测算的核心依据。'
      },
      {
        title: '核心功能',
        icon: 'Cpu',
        items: [
          { label: '新增产品', text: '创建新产品，填写产品名称、分类、售价等基础信息' },
          { label: '配方配置', text: '为产品添加原料组成，设置每种原料的用量' },
          { label: '编辑产品', text: '修改产品信息或调整配方组成' },
          { label: '复制产品', text: '基于现有产品快速创建相似产品' },
          { label: '批量导入', text: '支持Excel批量导入产品配方数据' }
        ]
      },
      {
        title: '配方配置',
        icon: 'Edit',
        items: [
          { label: '选择原料', text: '从原料库中选择所需原料' },
          { label: '设置用量', text: '输入每份产品所需的原料用量' },
          { label: '成本计算', text: '系统自动根据原料单价和用量计算成本' },
          { label: '配方调整', text: '可随时调整配方，系统会重新计算成本' }
        ]
      },
      {
        title: '字段说明',
        icon: 'Document',
        items: [
          { label: '产品名称', text: '产品的标准名称' },
          { label: '产品分类', text: '产品所属类别，便于分类管理' },
          { label: '售价', text: '产品的销售价格' },
          { label: '原料成本', text: '根据配方自动计算的成本' },
          { label: '毛利率', text: '系统根据售价和成本自动计算的毛利率' }
        ]
      },
      {
        tips: '提示：配方配置要准确，建议定期审核产品配方，确保与实际生产一致。'
      }
    ]
  },
  calculator: {
    title: '毛利测算',
    sections: [
      {
        title: '功能说明',
        icon: 'Cpu',
        description: '毛利测算工具帮助您快速计算产品的成本、毛利和毛利率，支持多种测算模式。'
      },
      {
        title: '测算模式',
        icon: 'Switch',
        items: [
          { label: '产品测算', text: '选择已有产品，系统自动根据配方计算成本' },
          { label: '自定义测算', text: '手动输入原料和用量，灵活测算任意组合' },
          { label: '套餐测算', text: '测算多个产品组合的套餐成本和毛利' }
        ]
      },
      {
        title: '测算步骤',
        icon: 'List',
        items: [
          { text: '1. 选择测算模式（产品/自定义/套餐）' },
          { text: '2. 选择产品或添加原料组成' },
          { text: '3. 输入销售价格（如需要）' },
          { text: '4. 系统自动计算成本和毛利' },
          { text: '5. 查看测算结果和分析' }
        ]
      },
      {
        title: '结果解读',
        icon: 'TrendCharts',
        items: [
          { label: '成本', text: '产品的原料总成本' },
          { label: '毛利额', text: '售价减去成本的利润金额' },
          { label: '毛利率', text: '毛利额占售价的百分比，反映盈利水平' },
          { label: '成本占比', text: '成本占售价的比例' }
        ]
      },
      {
        title: '历史记录',
        icon: 'Clock',
        description: '所有测算记录会自动保存，方便对比分析和决策参考。'
      },
      {
        tips: '提示：建议定期测算主力产品毛利，关注毛利率变化。毛利率低于30%的产品需要重点关注。'
      }
    ]
  },
  'ai-package': {
    title: 'AI智能套餐',
    sections: [
      {
        title: '功能说明',
        icon: 'StarFilled',
        description: 'AI智能套餐功能利用人工智能算法，根据您的产品库自动生成最优套餐组合，提升客单价和利润。'
      },
      {
        title: '核心功能',
        icon: 'Cpu',
        items: [
          { label: '智能推荐', text: 'AI分析产品特性，自动推荐套餐组合' },
          { label: '利润优化', text: '优先推荐高毛利产品组合，提升整体利润' },
          { label: '套餐生成', text: '一键生成套餐方案，包含定价建议' },
          { label: '方案对比', text: '对比不同套餐方案的毛利和吸引力' }
        ]
      },
      {
        title: '使用步骤',
        icon: 'List',
        items: [
          { text: '1. 选择套餐类型（双人餐/家庭餐/聚会餐等）' },
          { text: '2. 设置预算范围或目标毛利' },
          { text: '3. 选择必含产品（可选）' },
          { text: '4. 点击"生成套餐"获取AI推荐' },
          { text: '5. 查看方案详情，可手动调整' },
          { text: '6. 保存满意的套餐方案' }
        ]
      },
      {
        title: '套餐要素',
        icon: 'Document',
        items: [
          { label: '套餐名称', text: '建议取有吸引力的名称' },
          { label: '包含产品', text: '套餐包含的具体产品列表' },
          { label: '原价合计', text: '各产品单买价格总和' },
          { label: '套餐价', text: '建议的套餐销售价格' },
          { label: '套餐折扣', text: '套餐价相对原价的折扣比例' },
          { label: '套餐毛利', text: '套餐的整体毛利率' }
        ]
      },
      {
        tips: '提示：AI推荐的套餐方案仅供参考，建议结合实际经营情况进行调整。套餐折扣控制在85折左右较为合适。'
      }
    ]
  },
  douyin: {
    title: '抖音团购',
    sections: [
      {
        title: '功能说明',
        icon: 'VideoPlay',
        description: '抖音团购功能用于管理抖音平台的团购套餐，支持导入抖音商品数据并进行毛利分析。'
      },
      {
        title: '核心功能',
        icon: 'Cpu',
        items: [
          { label: '导入商品', text: '导入抖音后台导出的商品数据' },
          { label: '套餐关联', text: '将抖音套餐与系统产品配方关联' },
          { label: '毛利分析', text: '分析每个团购套餐的成本和毛利' },
          { label: '价格对比', text: '对比抖音售价与实际成本' },
          { label: '数据导出', text: '导出分析结果用于决策参考' }
        ]
      },
      {
        title: '导入说明',
        icon: 'Upload',
        items: [
          { text: '1. 从抖音商家后台导出商品明细' },
          { text: '2. 在系统中选择导入文件' },
          { text: '3. 系统自动解析商品信息' },
          { text: '4. 核对导入结果，处理异常数据' },
          { text: '5. 为商品关联系统配方' }
        ]
      },
      {
        title: '字段说明',
        icon: 'Document',
        items: [
          { label: '商品名称', text: '抖音平台显示的商品名称' },
          { label: '团购价', text: '抖音平台的销售价' },
          { label: '关联产品', text: '系统中对应的产品配方' },
          { label: '成本', text: '根据关联配方计算的成本' },
          { label: '毛利', text: '团购价减去成本的毛利额' },
          { label: '毛利率', text: '毛利占团购价的百分比' }
        ]
      },
      {
        tips: '提示：导入前请确保抖音商品名称与系统产品名称尽可能一致，便于自动匹配。定期分析抖音套餐毛利，优化团购策略。'
      }
    ]
  },
  logs: {
    title: '操作日志',
    sections: [
      {
        title: '功能说明',
        icon: 'Document',
        description: '操作日志记录系统中的所有重要操作，便于审计追踪和问题排查。'
      },
      {
        title: '记录内容',
        icon: 'List',
        items: [
          { label: '操作类型', text: '创建、修改、删除、导入、导出等' },
          { label: '操作对象', text: '操作涉及的数据对象（原料/产品/套餐等）' },
          { label: '操作详情', text: '具体的操作内容和变更数据' },
          { label: '操作时间', text: '操作发生的具体时间' },
          { label: '操作人员', text: '执行操作的用户' }
        ]
      },
      {
        title: '查询功能',
        icon: 'Search',
        items: [
          { text: '按操作类型筛选' },
          { text: '按日期范围查询' },
          { text: '按操作对象搜索' },
          { text: '按操作人员筛选' }
        ]
      },
      {
        title: '日志用途',
        icon: 'InfoFilled',
        items: [
          { text: '数据变更追踪 - 了解谁修改了什么数据' },
          { text: '问题排查 - 定位数据异常的原因' },
          { text: '操作审计 - 审查关键操作记录' },
          { text: '数据分析 - 统计操作频率和趋势' }
        ]
      },
      {
        tips: '提示：操作日志不可删除，系统会自动保留最近90天的详细记录。重要操作前请确认数据准确性。'
      }
    ]
  },
  settings: {
    title: '系统设置',
    sections: [
      {
        title: '功能说明',
        icon: 'Setting',
        description: '系统设置用于配置系统参数、管理基础数据和进行系统维护。'
      },
      {
        title: '基础设置',
        icon: 'Tools',
        items: [
          { label: '企业信息', text: '设置企业名称、联系方式等基础信息' },
          { label: '货币单位', text: '设置系统使用的货币单位' },
          { label: '小数位数', text: '设置金额和数量的小数位数' },
          { label: '默认毛利率', text: '设置目标毛利率参考值' }
        ]
      },
      {
        title: '数据管理',
        icon: 'DataLine',
        items: [
          { label: '数据备份', text: '导出系统数据进行备份' },
          { label: '数据恢复', text: '从备份文件恢复数据' },
          { label: '数据清理', text: '清理历史数据释放空间' },
          { label: '批量导入', text: '批量导入原料、产品等数据' }
        ]
      },
      {
        title: '系统维护',
        icon: 'Brush',
        items: [
          { label: '缓存清理', text: '清理系统缓存提升性能' },
          { label: '日志管理', text: '查看和管理系统日志' },
          { label: '版本信息', text: '查看当前系统版本' }
        ]
      },
      {
        title: '安全设置',
        icon: 'Lock',
        items: [
          { text: '修改登录密码' },
          { text: '设置自动退出时间' },
          { text: '登录设备管理' }
        ]
      },
      {
        tips: '提示：建议定期备份数据，重要设置修改前请确认影响范围。系统设置变更会记录到操作日志。'
      }
    ]
  }
}

const currentHelpTitle = computed(() => helpDocs[currentKey.value]?.title || '帮助文档')
const currentHelpContent = computed(() => helpDocs[currentKey.value]?.sections || [])
</script>

<style scoped>
/* 基础样式 */
.desktop-only {
  display: block;
}

.mobile-only {
  display: none;
}

.help-dialog :deep(.el-dialog__body) {
  padding: 0;
  max-height: 65vh;
  overflow: hidden;
}

.help-container {
  display: flex;
  height: 100%;
  min-height: 500px;
}

/* 桌面端侧边栏 */
.help-sidebar {
  width: 200px;
  background: var(--slate-50);
  border-right: 1px solid var(--slate-200);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.sidebar-header {
  padding: 16px 20px;
  border-bottom: 1px solid var(--slate-200);
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 600;
  color: var(--slate-700);
  font-size: 15px;
}

.sidebar-header .el-icon {
  color: var(--primary);
  font-size: 20px;
}

.sidebar-menu {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: var(--radius);
  cursor: pointer;
  transition: all 0.2s ease;
  margin-bottom: 4px;
  color: var(--slate-600);
  font-size: 14px;
}

.menu-item:hover {
  background: var(--slate-100);
  color: var(--slate-800);
}

.menu-item.active {
  background: var(--primary);
  color: white;
}

/* 主内容区 */
.help-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.main-header {
  padding: 16px 24px;
  border-bottom: 1px solid var(--slate-200);
  background: white;
}

.main-header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--slate-800);
}

.main-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

/* 桌面端内容样式 */
.section-box {
  margin-bottom: 24px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--slate-800);
  margin: 0 0 12px 0;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--slate-200);
}

.section-title .el-icon {
  color: var(--primary);
  font-size: 18px;
}

.section-desc {
  font-size: 14px;
  color: var(--slate-600);
  line-height: 1.6;
  margin: 0 0 12px 0;
}

.item-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.list-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 0;
  border-bottom: 1px solid var(--slate-100);
  font-size: 14px;
  line-height: 1.5;
}

.item-tag {
  flex-shrink: 0;
  font-weight: 600;
  color: var(--primary);
  min-width: 80px;
}

.tips-alert {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  background: var(--primary-lighter);
  border: 1px solid var(--primary-light);
  border-radius: var(--radius);
  padding: 16px;
  margin-top: 16px;
}

.tips-alert .el-icon {
  color: var(--primary);
  font-size: 18px;
  flex-shrink: 0;
}

/* 平板适配 */
@media (max-width: 1024px) {
  .help-sidebar {
    width: 180px;
  }
}

/* 移动端适配 */
@media (max-width: 768px) {
  .desktop-only {
    display: none !important;
  }

  .mobile-only {
    display: block !important;
  }

  .help-dialog :deep(.el-dialog) {
    width: 95% !important;
    margin: 10px auto;
    max-height: 90vh;
  }

  .help-dialog :deep(.el-dialog__body) {
    max-height: calc(90vh - 130px);
    padding: 0;
  }

  .help-container {
    flex-direction: column;
    min-height: auto;
    height: auto;
  }

  /* 移动端顶部导航 */
  .mobile-header {
    background: var(--slate-50);
    border-bottom: 1px solid var(--slate-200);
    padding: 12px 16px;
  }

  .mobile-title {
    font-size: 13px;
    color: var(--slate-500);
    margin-bottom: 10px;
    font-weight: 500;
  }

  .mobile-nav-scroll {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding-bottom: 4px;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
  }

  .mobile-nav-scroll::-webkit-scrollbar {
    display: none;
  }

  .mobile-nav-item {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 8px 12px;
    background: white;
    border-radius: 8px;
    border: 1px solid var(--slate-200);
    cursor: pointer;
    min-width: 64px;
  }

  .mobile-nav-item.active {
    background: var(--primary);
    border-color: var(--primary);
  }

  .nav-icon-box {
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--primary);
    font-size: 18px;
  }

  .mobile-nav-item.active .nav-icon-box {
    color: white;
  }

  .nav-text {
    font-size: 11px;
    color: var(--slate-600);
    white-space: nowrap;
  }

  .mobile-nav-item.active .nav-text {
    color: white;
  }

  /* 移动端主内容 */
  .main-header {
    padding: 12px 16px;
  }

  .main-header h2 {
    font-size: 16px;
  }

  .main-content {
    padding: 12px;
    background: var(--slate-50);
  }

  /* 移动端卡片 */
  .mobile-box {
    margin-bottom: 12px;
  }

  .mobile-box-card {
    background: white;
    border-radius: 8px;
    border: 1px solid var(--slate-200);
    overflow: hidden;
  }

  .box-title {
    padding: 12px 16px;
    background: var(--slate-50);
    border-bottom: 1px solid var(--slate-200);
    font-weight: 600;
    font-size: 14px;
    color: var(--slate-800);
  }

  .box-body {
    padding: 16px;
  }

  .box-desc {
    font-size: 13px;
    color: var(--slate-600);
    line-height: 1.6;
    margin: 0 0 12px 0;
  }

  .box-items {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .box-item {
    padding: 8px 0;
    border-bottom: 1px solid var(--slate-100);
    font-size: 13px;
    line-height: 1.5;
  }

  .box-item:last-child {
    border-bottom: none;
  }

  .box-label {
    display: block;
    font-weight: 600;
    color: var(--primary);
    margin-bottom: 2px;
  }

  .box-text {
    color: var(--slate-600);
  }

  .box-tips {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    background: var(--primary-lighter);
    border: 1px solid var(--primary-light);
    border-radius: 8px;
    padding: 12px;
    margin-top: 12px;
  }

  .box-tips .el-icon {
    color: var(--primary);
    font-size: 16px;
    flex-shrink: 0;
    margin-top: 2px;
  }

  .box-tips span {
    font-size: 12px;
    color: var(--slate-700);
    line-height: 1.5;
  }
}
</style>