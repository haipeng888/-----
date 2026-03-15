# AI智能套餐搭配系统 - 技术文档

## 一、系统概述

### 1.1 系统定位
AI智能套餐搭配系统是基于DeepSeek大语言模型的餐饮套餐智能推荐引擎，通过分析原料档案和产品配方数据，自动生成符合成本控制和营销策略的套餐组合方案。

### 1.2 核心能力
- **智能搭配**：基于AI算法分析产品组合，生成最优套餐方案
- **成本控制**：自动计算成本、建议售价和毛利率
- **营销策略支持**：根据目标人群、口味偏好生成差异化套餐
- **数据驱动**：实时读取数据库，确保方案基于最新产品信息

---

## 二、技术架构

### 2.1 系统架构图

```
┌─────────────────────────────────────────────────────────────┐
│                        前端界面层                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  参数配置面板 │  │  结果展示面板 │  │  操作按钮区  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP请求
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                        API网关层                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Express.js + 限流中间件 + 缓存机制                  │   │
│  └─────────────────────────────────────────────────────┘   │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        ▼            ▼            ▼
┌──────────────┐ ┌──────────┐ ┌──────────────┐
│   AI控制器    │ │ 数据查询  │ │  缓存服务    │
│  (aiController)│ │  (Model) │ │ (node-cache) │
└──────┬───────┘ └────┬─────┘ └──────────────┘
       │              │
       ▼              ▼
┌─────────────────────────────────────┐
│         DeepSeek AI服务             │
│  ┌─────────────────────────────┐   │
│  │  模型: deepseek-chat        │   │
│  │  温度: 0.7 (平衡创造性)      │   │
│  │  最大Token: 2000            │   │
│  └─────────────────────────────┘   │
└─────────────────────────────────────┘
```

### 2.2 数据流向

```
用户请求 → 参数验证 → 数据查询 → Prompt构建 → AI调用 → 结果解析 → 缓存存储 → 返回前端
```

---

## 三、数据收集与来源

### 3.1 数据源

| 数据类型 | 来源表 | 字段 | 用途 |
|---------|--------|------|------|
| **原料档案** | materials | id, name, category, purchasePrice, unit, yieldRate | 成本分析、库存评估 |
| **产品配方** | products | id, name, category, unitCost | 产品选择、成本计算 |
| **配方明细** | product_materials | materialName, netQuantity | 原料构成分析 |

### 3.2 数据获取逻辑

```javascript
// 原料数据获取
const materials = await Material.findAll({
  attributes: ['id', 'name', 'category', 'purchasePrice', 'unit', 'yieldRate'],
  order: [['category', 'ASC'], ['name', 'ASC']]
});

// 产品数据获取（包含配方明细）
const products = await Product.findAll({
  attributes: ['id', 'name', 'category', 'unitCost'],
  include: [{
    model: ProductMaterial,
    as: 'materials',
    attributes: ['materialName', 'netQuantity']
  }],
  order: [['category', 'ASC'], ['name', 'ASC']]
});
```

### 3.3 数据预处理

**Token限制处理**：
- 原料数据：最多取前50种（避免超出AI模型Token限制）
- 产品数据：最多取前30种
- 数据格式：转换为简洁的文本描述，减少Token消耗

---

## 四、AI算法原理

### 4.1 核心技术栈

| 技术组件 | 说明 |
|---------|------|
| **AI模型** | DeepSeek Chat (deepseek-chat) |
| **API接口** | OpenAI-compatible REST API |
| **Prompt工程** | 系统Prompt + 用户Prompt组合 |
| **输出格式** | JSON结构化输出 |

### 4.2 Prompt设计策略

#### 4.2.1 系统Prompt（System Prompt）

```
你是一位专业的餐饮套餐搭配顾问，擅长根据原料档案和产品配方设计高性价比的套餐组合。

你的任务：
1. 分析提供的原料库存和产品配方数据
2. 根据用户约束条件（预算、毛利要求、口味偏好）设计套餐
3. 计算套餐成本和建议售价
4. 提供搭配理由和优化建议

约束规则：
- 套餐毛利不得低于用户要求的最低毛利率
- 优先使用库存充足的原料制作的产品
- 考虑口味搭配合理性（避免冲突食材）
- 考虑营养均衡（蛋白质/碳水/脂肪搭配）
- 套餐产品数量建议2-4个

输出要求：
- 必须返回有效的JSON格式
- 所有数值保留2位小数
- 产品必须从提供的产品列表中选择
```

#### 4.2.2 用户Prompt（User Prompt）

```
【原料库存】（共150种，展示前50种）：
- 鸡肉(肉类): 15元/kg, 出成率85%
- 生菜(蔬菜): 5元/kg, 出成率95%
...

【现有产品】（共58种，展示前30种）：
- 奥尔良鸡肉卷: 成本5.20元
- 蔬菜沙拉: 成本3.50元
...

【约束条件】：
- 目标售价：25元
- 最低毛利率：30%
- 套餐人数：2人
- 特殊要求：清淡口味，适合午餐

请设计一个符合以上要求的套餐方案，返回JSON格式。
```

### 4.3 决策逻辑框架

```
┌─────────────────────────────────────────┐
│           约束条件解析层                 │
│  - 目标售价范围                          │
│  - 最低毛利率阈值                        │
│  - 口味偏好标签                          │
│  - 套餐人数需求                          │
└────────────────────┬────────────────────┘
                     ▼
┌─────────────────────────────────────────┐
│           产品筛选层                     │
│  - 按成本筛选（目标售价×(1-毛利率)）      │
│  - 按分类筛选（如只选主食+小食）          │
│  - 按口味标签匹配                        │
└────────────────────┬────────────────────┘
                     ▼
┌─────────────────────────────────────────┐
│           组合优化层                     │
│  - 产品数量：2-4个                       │
│  - 营养均衡：蛋白质+碳水+脂肪            │
│  - 口味搭配：避免冲突组合                │
│  - 成本控制：总成本 ≤ 目标售价×(1-毛利率) │
└────────────────────┬────────────────────┘
                     ▼
┌─────────────────────────────────────────┐
│           结果生成层                     │
│  - 套餐命名                              │
│  - 成本计算                              │
│  - 售价建议                              │
│  - 搭配理由                              │
└─────────────────────────────────────────┘
```

---

## 五、关键参数设置

### 5.1 AI模型参数

| 参数 | 值 | 说明 |
|-----|---|------|
| `model` | deepseek-chat | 使用的AI模型 |
| `temperature` | 0.7 | 创造性 vs 确定性平衡 |
| `max_tokens` | 2000 | 最大输出长度 |
| `response_format` | json_object | 强制JSON输出 |

### 5.2 业务约束参数

| 参数 | 默认值 | 范围 | 说明 |
|-----|-------|------|------|
| `targetPrice` | 25元 | 1-1000元 | 套餐目标售价 |
| `minProfitRate` | 30% | 10%-70% | 最低毛利率要求 |
| `servings` | 1人 | 1-4人 | 套餐服务人数 |
| `maxProducts` | 4个 | 2-4个 | 套餐内产品数量上限 |

### 5.3 系统性能参数

| 参数 | 值 | 说明 |
|-----|---|------|
| `timeout` | 30秒 | API调用超时时间 |
| `rateLimit` | 10次/分钟 | 限流保护 |
| `cacheTTL` | 300秒 | 结果缓存时间 |
| `maxMaterials` | 50种 | 传给AI的原料数量上限 |
| `maxProducts` | 30种 | 传给AI的产品数量上限 |

---

## 六、API接口规范

### 6.1 生成套餐建议

**请求**
```http
POST /api/ai/generate-package
Content-Type: application/json

{
  "constraints": {
    "targetPrice": 25.00,
    "minProfitRate": 30,
    "servings": 2,
    "requirements": "清淡口味，适合午餐",
    "tastePreference": "清淡"
  }
}
```

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "packageName": "双人经典汉堡套餐",
    "description": "包含劲脆鸡腿汉堡、可乐、上校鸡块和爆浆熔岩糍粑，满足两人份需求，搭配均衡。",
    "products": [
      {
        "productId": "18559694209",
        "productName": "劲脆鸡腿中国汉堡",
        "quantity": 2,
        "unitCost": 2.92
      }
    ],
    "totalCost": 10.06,
    "suggestedPrice": 25.00,
    "profitRate": 59.76,
    "reasoning": "搭配理由说明..."
  }
}
```

### 6.2 获取数据摘要

**请求**
```http
GET /api/ai/data-summary
```

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "materialCount": 83,
    "productCount": 58,
    "lastUpdated": 1700000000000
  }
}
```

---

## 七、缓存机制

### 7.1 缓存策略

```
┌─────────────────────────────────────────┐
│  请求 → 生成缓存Key → 检查缓存 → 命中？  │
│                      ↓                  │
│              是 → 返回缓存结果          │
│              否 → 调用AI → 存储缓存     │
└─────────────────────────────────────────┘
```

### 7.2 缓存Key生成

```javascript
const cacheKey = MD5(JSON.stringify(constraints))
// 相同的约束条件会生成相同的Key，实现结果复用
```

### 7.3 缓存清理

- 自动过期：5分钟（300秒）
- 手动清理：提供 `/api/ai/clear-cache` 接口

---

## 八、安全与限流

### 8.1 限流机制

```javascript
// 每分钟最多10次请求
const aiRateLimiter = (req, res, next) => {
  const clientId = req.ip;
  const key = `ai_req_${clientId}`;
  const current = requestCache.get(key) || 0;
  
  if (current >= 10) {
    return res.status(429).json({
      code: 429,
      message: '请求过于频繁，请稍后再试'
    });
  }
  
  requestCache.set(key, current + 1);
  next();
};
```

### 8.2 API KEY保护

- 存储在环境变量 `.env` 中
- 不提交到版本控制（.gitignore）
- 生产环境建议使用密钥管理服务

---

## 九、监控与日志

### 9.1 日志记录

```javascript
console.log('调用DeepSeek API生成套餐建议...');
console.log(`DeepSeek API调用成功，耗时: ${duration}ms`);
console.error('DeepSeek API调用失败:', error.message);
```

### 9.2 性能指标

- API响应时间
- 缓存命中率
- 错误率统计
- Token消耗量

---

## 十、部署配置

### 10.1 环境变量

```env
# DeepSeek API配置
DEEPSEEK_API_KEY=your_api_key_here
DEEPSEEK_MODEL=deepseek-chat

# 前端地址（用于CORS）
FRONTEND_URL=http://localhost:5173
```

### 10.2 依赖安装

```bash
# 后端
cd backend
npm install axios node-cache

# 前端
cd profit-calculator
npm install sass --save-dev
```

---

## 十一、故障排查

### 11.1 常见问题

| 问题 | 原因 | 解决方案 |
|-----|------|---------|
| 404错误 | 后端服务未启动 | 启动后端服务器 |
| 429错误 | 请求过于频繁 | 等待60秒后重试 |
| API KEY错误 | 未配置或配置错误 | 检查.env文件 |
| 超时错误 | 网络或AI服务问题 | 检查网络连接 |

### 11.2 调试方法

1. 查看后端日志
2. 检查浏览器Network面板
3. 使用Postman测试API
4. 查看缓存状态 `/api/ai/status`

---

## 十二、成本联动更新机制

### 12.1 问题背景

当原料档案的单价发生变化时，需要自动同步更新：
1. **产品配方**的单位成本
2. **抖音团购套餐**中关联产品的成本快照

### 12.2 联动更新流程

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        成本联动更新流程                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  1. 原料价格变动                                                             │
│     └── 调用 PUT /api/materials/:id                                         │
│         └── 检测价格是否有变化                                               │
│             └── 触发联动更新                                                │
│                                                                             │
│  2. 产品成本重新计算                                                         │
│     └── 查询 product_materials 中使用了该原料的所有产品                       │
│         └── 重新计算：unit_cost = SUM(purchase_price × net_quantity)        │
│             └── 更新 products.unit_cost                                     │
│                 └── 触发抖音套餐成本更新                                      │
│                                                                             │
│  3. 抖音套餐成本更新（级联）                                                  │
│     └── 查询 douyin_packages.linked_products 中包含该产品的套餐               │
│         └── 更新 linked_products 中的 unitCost 快照                          │
│             └── 完成成本联动                                                  │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 12.3 实现代码

**文件位置**: `backend/src/routes/materials.js`

```javascript
// 更新原料时同步更新关联产品成本
router.put('/:id', async (req, res) => {
  // ... 原有更新逻辑 ...

  // 同步更新所有关联产品的成本
  let updatedProducts = 0;
  let updatedDouyinPackages = 0;
  const hasPriceChange = oldData.purchasePrice !== newData.purchasePrice;

  if (hasPriceChange) {
    const now = Date.now();

    // 1. 查找所有使用这个原料的产品
    const [productMaterials] = await sequelize.query(
      'SELECT product_id FROM product_materials WHERE material_id = ? AND is_cost_reference = 1',
      { replacements: [req.params.id] }
    );

    for (const pm of productMaterials) {
      // 2. 重新计算产品单位成本
      const [materials] = await sequelize.query(
        `SELECT m.purchase_price, pm.net_quantity, pm.is_cost_reference
         FROM product_materials pm
         JOIN materials m ON pm.material_id = m.id
         WHERE pm.product_id = ?`,
        { replacements: [pm.product_id] }
      );

      let newUnitCost = 0;
      for (const m of materials) {
        if (m.is_cost_reference) {
          newUnitCost += parseFloat(m.purchase_price) * parseFloat(m.net_quantity);
        }
      }

      // 3. 更新产品单位成本
      await sequelize.query(
        'UPDATE products SET unit_cost = ?, updated_at = ? WHERE id = ?',
        { replacements: [newUnitCost, now, pm.product_id] }
      );
      updatedProducts++;

      // 4. 同步更新抖音套餐中关联该产品的成本
      const [douyinPackages] = await sequelize.query(
        'SELECT id, linked_products FROM douyin_packages WHERE linked_products LIKE ?',
        { replacements: [`%"productId":"${pm.product_id}"%`] }
      );

      for (const pkg of douyinPackages) {
        let linkedProducts = JSON.parse(pkg.linked_products || '[]');
        let updated = false;

        linkedProducts = linkedProducts.map(lp => {
          if (lp.productId === pm.product_id) {
            updated = true;
            return { ...lp, unitCost: newUnitCost };
          }
          return lp;
        });

        if (updated) {
          await sequelize.query(
            'UPDATE douyin_packages SET linked_products = ?, updated_at = ? WHERE id = ?',
            { replacements: [JSON.stringify(linkedProducts), now, pkg.id] }
          );
          updatedDouyinPackages++;
        }
      }
    }
  }

  res.json({
    code: 200,
    data: formatMaterial(updatedMaterial),
    message: updatedProducts > 0
      ? `修改成功，已同步更新${updatedProducts}个关联产品成本，${updatedDouyinPackages}个抖音套餐`
      : '修改成功'
  });
});
```

### 12.4 API响应示例

**成功响应（有成本联动更新）**:
```json
{
  "code": 200,
  "data": {
    "id": "M001",
    "name": "鸡翅根",
    "purchasePrice": 12.50,
    ...
  },
  "message": "修改成功，已同步更新3个关联产品成本，5个抖音套餐"
}
```

**成功响应（无价格变动）**:
```json
{
  "code": 200,
  "data": { ... },
  "message": "修改成功"
}
```

### 12.5 注意事项

1. **性能考虑**: 当关联产品较多时，联动更新可能需要一定时间
2. **事务处理**: 建议在生产环境中使用数据库事务保证数据一致性
3. **错误处理**: 成本联动更新失败不应影响原料本身的更新操作

---

*文档版本：v1.1*  
*更新日期：2026-03-10*  
*更新内容：新增成本联动更新机制章节*  
*作者：AI助手*
