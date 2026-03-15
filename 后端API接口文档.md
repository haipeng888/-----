# 不老基毛利测算工具 - 后端API接口文档

## 基础信息

- **基础URL**: `/api`
- **响应格式**: JSON
- **字符编码**: UTF-8

## 通用响应格式

```typescript
interface ApiResponse<T> {
  code: number      // 状态码：200成功，其他为错误码
  message: string   // 提示信息
  data: T           // 响应数据
}
```

## 分页响应格式

```typescript
interface PaginatedResponse<T> {
  list: T[]         // 数据列表
  total: number     // 总记录数
  page: number      // 当前页码
  pageSize: number  // 每页条数
}
```

---

## 一、原料档案接口

### 1. 获取原料列表

**请求**
- **Method**: GET
- **URL**: `/materials`
- **Query参数**:
  - `category` (可选): 分类筛选
  - `keyword` (可选): 关键词搜索
  - `sortField` (可选): 排序字段（id/name/category/bulkPurchasePrice/bulkQuantity/purchasePrice/yieldRate/createdAt/updatedAt）
  - `sortOrder` (可选): 排序方向（asc/desc）

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": "BLJ00018",
      "name": "70-80腿肉",
      "category": "meat",
      "unit": "g",
      "purchasePrice": 0.0250,
      "yieldRate": 100,
      "supplier": "",
      "remark": "",
      "bulkPurchasePrice": 270.00,
      "bulkQuantity": 1000.00,
      "bulkUnit": "箱",
      "priceCalcMode": "auto",
      "createdAt": 1700000000000,
      "updatedAt": 1700000000000
    }
  ]
}
```

### 2. 获取单个原料

**请求**
- **Method**: GET
- **URL**: `/materials/:id`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "BLJ00018",
    "name": "70-80腿肉",
    "category": "meat",
    "unit": "g",
    "purchasePrice": 0.025,
    "yieldRate": 100,
    "supplier": "",
    "remark": "",
    "createdAt": 1700000000000,
    "updatedAt": 1700000000000
  }
}
```

### 3. 新增原料

**请求**
- **Method**: POST
- **URL**: `/materials`
- **Body**:
```json
{
  "id": "BLJ00018",
  "name": "70-80腿肉",
  "category": "meat",
  "unit": "g",
  "bulkPurchasePrice": 270.00,
  "bulkQuantity": 1000.00,
  "purchasePrice": 0.2700,
  "yieldRate": 100,
  "supplier": "",
  "remark": "",
  "operator": "管理员"
}
```

**说明**:
- `purchasePrice` 可由系统自动计算：整件采购价 ÷ 整件数量（当`priceCalcMode`为`auto`时）
- `bulkPurchasePrice` 必须 ≥ 0
- `bulkQuantity` 必须 > 0（自动计算模式下）
- `bulkUnit` 为用户自定义的整件单位，如：箱、袋、桶、件等
- `priceCalcMode` 为计算模式：`auto`（自动计算）或 `manual`（手动输入）
- 当`priceCalcMode`为`manual`时，可直接传入`purchasePrice`，系统将跳过自动计算

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "BLJ00018",
    "name": "70-80腿肉",
    "category": "meat",
    "unit": "g",
    "bulkPurchasePrice": 270.00,
    "bulkQuantity": 1000.00,
    "purchasePrice": 0.2700,
    "yieldRate": 100,
    "supplier": "",
    "remark": "",
    "createdAt": 1700000000000,
    "updatedAt": 1700000000000
  }
}
```

### 4. 更新原料

**请求**
- **Method**: PUT
- **URL**: `/materials/:id`
- **Body**:
```json
{
  "name": "70-80腿肉",
  "bulkPurchasePrice": 280.00,
  "bulkQuantity": 1000.00,
  "operator": "管理员"
}
```

**说明**:
- 如果更新了 `bulkPurchasePrice` 或 `bulkQuantity` 且 `priceCalcMode` 为 `auto`，系统会自动重新计算 `purchasePrice`
- 系统会自动记录价格变更历史
- 支持切换 `priceCalcMode`，切换时会根据新模式重新计算或保留当前值

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "BLJ00018",
    "name": "70-80腿肉",
    "bulkPurchasePrice": 280.00,
    "bulkQuantity": 1000.00,
    "purchasePrice": 0.2800,
    "updatedAt": 1700000000000
  }
}
```

### 5. 删除原料

**请求**
- **Method**: DELETE
- **URL**: `/materials/:id`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

### 6. 批量更新价格

**请求**
- **Method**: POST
- **URL**: `/materials/batch-update-price`
- **Body**:
```json
{
  "category": "meat",
  "rate": 10  // 涨价10%
}
```

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

### 7. 批量修改原料分类 ⭐新增

**请求**
- **Method**: POST
- **URL**: `/materials/batch-update-category`
- **Body**:
```json
{
  "ids": ["BLJ00018", "BLJ00019", "BLJ00020"],
  "category": "meat"
}
```

**说明**:
- `ids`: 要修改分类的原料ID数组
- `category`: 目标分类代码
- 系统会批量更新所有指定原料的分类
- 会记录操作日志

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "updated": 3,
    "ids": ["BLJ00018", "BLJ00019", "BLJ00020"],
    "category": "meat"
  }
}
```

### 8. 获取分类列表 ⭐新增

**请求**
- **Method**: GET
- **URL**: `/materials/categories`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": [
    { "value": "meat", "label": "肉类" },
    { "value": "vegetable", "label": "蔬菜" },
    { "value": "seasoning", "label": "调料" },
    { "value": "packaging", "label": "包装" },
    { "value": "other", "label": "其他" }
  ]
}
```

### 9. 保存分类列表 ⭐新增

**请求**
- **Method**: POST
- **URL**: `/materials/categories`
- **Body**:
```json
{
  "categories": [
    { "value": "meat", "label": "肉类" },
    { "value": "vegetable", "label": "蔬菜" },
    { "value": "seasoning", "label": "调料" },
    { "value": "packaging", "label": "包装" },
    { "value": "other", "label": "其他" },
    { "value": "custom_123", "label": "新分类" }
  ]
}
```

**说明**:
- 全量更新分类列表
- 如果分类下有原料，该分类不能被删除
- 分类编码（value）必须唯一

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": [
    { "value": "meat", "label": "肉类" },
    { "value": "vegetable", "label": "蔬菜" },
    { "value": "seasoning", "label": "调料" },
    { "value": "packaging", "label": "包装" },
    { "value": "other", "label": "其他" },
    { "value": "custom_123", "label": "新分类" }
  ]
}
```

### 10. 获取原料价格变更历史 ⭐新增

**请求**
- **Method**: GET
- **URL**: `/materials/:id/price-history`
- **Query参数**:
  - `page` (可选): 页码，默认1
  - `pageSize` (可选): 每页条数，默认20

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "PH_1700000000000_abc123",
        "timestamp": 1700000000000,
        "operator": "管理员",
        "materialId": "BLJ00018",
        "materialName": "70-80腿肉",
        "oldBulkPurchasePrice": 270.00,
        "newBulkPurchasePrice": 280.00,
        "oldBulkQuantity": 1000.00,
        "newBulkQuantity": 1000.00,
        "oldPurchasePrice": 0.2700,
        "newPurchasePrice": 0.2800
      }
    ],
    "total": 5,
    "page": 1,
    "pageSize": 20
  }
}
```

### 10. 计算采购单价 ⭐新增

**请求**
- **Method**: POST
- **URL**: `/materials/calculate-price`
- **Body**:
```json
{
  "bulkPurchasePrice": 270,
  "bulkQuantity": 1000,
  "bulkUnit": "箱",
  "unit": "g"
}
```

**说明**:
- 用于前端实时计算采购单价
- 整件数量必须大于0
- `bulkUnit` 和 `unit` 为可选参数，用于返回计算说明

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "purchasePrice": 0.27,
    "bulkPurchasePrice": 270,
    "bulkQuantity": 1000,
    "bulkUnit": "箱",
    "unit": "g",
    "formula": "270.00元/箱 ÷ 1000g = 0.2700元/g"
  }
}
```

### 11. 切换计算模式 ⭐新增

**请求**
- **Method**: POST
- **URL**: `/materials/:id/toggle-calc-mode`
- **Body**:
```json
{
  "mode": "manual",
  "operator": "管理员"
}
```

**说明**:
- `mode`: 目标计算模式，`auto`（自动计算）或 `manual`（手动输入）
- 切换到 `auto` 模式时，系统会根据当前整件采购价和整件数量重新计算采购单价
- 切换到 `manual` 模式时，系统会保留当前采购单价值
- 系统会记录计算模式变更历史

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "BLJ00018",
    "priceCalcMode": "manual",
    "purchasePrice": 0.27,
    "updatedAt": 1700000000000
  }
}
```

---

> **注意**: 接口编号 7-11 为新增接口，后端需要实现对应的批量修改分类和分类管理功能

---

## 二、产品配方接口

### 1. 获取产品列表

**请求**
- **Method**: GET
- **URL**: `/products`
- **Query参数**:
  - `category` (可选): 分类筛选
  - `keyword` (可选): 关键词搜索
  - `isActive` (可选): 是否启用

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": "18559694209",
      "name": "奥尔良鸡肉卷",
      "category": "wrap",
      "materials": [
        {
          "materialId": "BLJ00018",
          "materialName": "70-80腿肉",
          "netQuantity": 1.5,
          "grossQuantity": 1.5,
          "isCostReference": true
        }
      ],
      "unitCost": 8.5,
      "isActive": true,
      "createdAt": 1700000000000,
      "updatedAt": 1700000000000
    }
  ]
}
```

### 2. 获取单个产品

**请求**
- **Method**: GET
- **URL**: `/products/:id`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "18559694209",
    "name": "奥尔良鸡肉卷",
    "category": "wrap",
    "materials": [...],
    "unitCost": 8.5,
    "isActive": true,
    "createdAt": 1700000000000,
    "updatedAt": 1700000000000
  }
}
```

### 3. 新增产品

**请求**
- **Method**: POST
- **URL**: `/products`
- **Body**:
```json
{
  "id": "18559694209",
  "name": "奥尔良鸡肉卷",
  "category": "wrap",
  "materials": [
    {
      "materialId": "BLJ00018",
      "materialName": "70-80腿肉",
      "netQuantity": 1.5,
      "grossQuantity": 1.5,
      "isCostReference": true
    }
  ],
  "isActive": true
}
```

### 4. 更新产品

**请求**
- **Method**: PUT
- **URL**: `/products/:id`

### 5. 删除产品

**请求**
- **Method**: DELETE
- **URL**: `/products/:id`

### 6. 复制产品

**请求**
- **Method**: POST
- **URL**: `/products/:id/copy`
- **Body**:
```json
{
  "newName": "奥尔良鸡肉卷_副本"
}
```

---

## 三、Excel导入接口

### 1. 解析BOM Excel文件

**请求**
- **Method**: POST
- **URL**: `/import/parse`
- **Content-Type**: `multipart/form-data`
- **Body**: FormData with file

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "materials": [...],
    "products": [...],
    "errors": []
  }
}
```

### 2. 确认导入BOM

**请求**
- **Method**: POST
- **URL**: `/import/confirm`
- **Body**:
```json
{
  "materials": [...],
  "products": [...],
  "mode": "overwrite",  // overwrite/skip/merge
  "fileName": "BOM.xlsx"
}
```

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

### 3. 解析抖音商品Excel文件 ⭐新增

**请求**
- **Method**: POST
- **URL**: `/import/douyin/parse`
- **Content-Type**: `multipart/form-data`
- **Body**: FormData with file

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "packages": [
      {
        "id": "7044173548193056772",
        "name": "【超值】奥尔良鸡肉卷套餐",
        "salePrice": 12.90,
        "originalPrice": 18.00,
        "channel": "仅线上售卖",
        "status": "在线"
      }
    ],
    "errors": []
  }
}
```

### 4. 确认导入抖音套餐 ⭐新增

**请求**
- **Method**: POST
- **URL**: `/import/douyin/confirm`
- **Body**:
```json
{
  "packages": [...],
  "fileName": "商品明细_xxx.xlsx"
}
```

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "imported": 10,
    "failed": 0
  }
}
```

---

## 四、操作日志接口 ⭐更新

### 1. 保存操作日志 ⭐新增

**请求**
- **Method**: POST
- **URL**: `/logs/operations`
- **Body**:
```json
{
  "id": "LOG_xxx",
  "timestamp": 1700000000000,
  "operator": "管理员",
  "type": "create",
  "targetType": "material",
  "targetId": "BLJ00018",
  "targetName": "70-80腿肉",
  "description": "新增原料 \"70-80腿肉\" (BLJ00018)",
  "details": {}
}
```

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "LOG_xxx"
  }
}
```

### 2. 批量保存操作日志 ⭐新增

**请求**
- **Method**: POST
- **URL**: `/logs/operations/batch`
- **Body**:
```json
{
  "logs": [
    {
      "id": "LOG_xxx",
      "timestamp": 1700000000000,
      "operator": "管理员",
      "type": "create",
      "targetType": "material",
      "description": "新增原料"
    }
  ]
}
```

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "count": 1
  }
}
```

### 3. 获取操作日志列表

**请求**
- **Method**: GET
- **URL**: `/logs/operations`
- **Query参数**:
  - `type` (可选): 操作类型
  - `targetType` (可选): 对象类型
  - `keyword` (可选): 关键词
  - `page` (可选): 页码，默认1
  - `pageSize` (可选): 每页条数，默认20

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "LOG_xxx",
        "timestamp": 1700000000000,
        "operator": "管理员",
        "type": "create",
        "targetType": "material",
        "targetId": "BLJ00018",
        "targetName": "70-80腿肉",
        "description": "新增原料 \"70-80腿肉\" (BLJ00018)"
      }
    ],
    "total": 100,
    "page": 1,
    "pageSize": 20
  }
}
```

### 4. 获取导入历史

**请求**
- **Method**: GET
- **URL**: `/logs/import-history`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": "IMPORT_xxx",
      "timestamp": 1700000000000,
      "operator": "管理员",
      "fileName": "BOM.xlsx",
      "materialCount": 50,
      "productCount": 20,
      "importMode": "overwrite",
      "status": "success",
      "errors": []
    }
  ]
}
```

### 5. 获取抖音导入历史

**请求**
- **Method**: GET
- **URL**: `/logs/douyin-import-history`

### 6. 清空操作日志

**请求**
- **Method**: DELETE
- **URL**: `/logs/operations`

### 7. 清空导入历史

**请求**
- **Method**: DELETE
- **URL**: `/logs/import-history`

### 8. 清空抖音导入历史

**请求**
- **Method**: DELETE
- **URL**: `/logs/douyin-import-history`

### 9. 手动触发日志清理 ⭐新增

**请求**
- **Method**: POST
- **URL**: `/logs/cleanup`
- **说明**: 手动触发清理7天前的日志（用于测试）

**响应**
```json
{
  "code": 200,
  "message": "日志清理完成",
  "data": null
}
```

> **定时清理说明**: 服务器会自动每周一凌晨3点清理7天前的操作日志、导入历史和抖音导入历史

---

## 五、测算记录接口 ⭐新增

### 1. 获取测算记录列表

**请求**
- **Method**: GET
- **URL**: `/calculations`
- **Query参数**:
  - `type` (可选): 测算类型 (single/combo/break_even/fixed_cost)
  - `keyword` (可选): 关键词搜索
  - `startDate` (可选): 开始时间戳
  - `endDate` (可选): 结束时间戳
  - `isFavorite` (可选): 是否只返回收藏记录
  - `page` (可选): 页码，默认1
  - `pageSize` (可选): 每页条数，默认20

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "CALC_xxx",
        "name": "奥尔良鸡肉卷 - 单品测算",
        "type": "single",
        "createdAt": 1700000000000,
        "updatedAt": 1700000000000,
        "params": {
          "productId": "18559694209",
          "productName": "奥尔良鸡肉卷",
          "salePrice": 12.00,
          "costPrice": 8.50,
          "quantity": 1
        },
        "result": {
          "revenue": 12.00,
          "cost": 8.50,
          "profit": 3.50,
          "profitRate": 29.17,
          "channelCommission": 0,
          "actualRevenue": 12.00,
          "fixedCostAllocation": 0,
          "breakEvenPoint": 0,
          "breakEvenRevenue": 0,
          "safetyMargin": 0
        },
        "notes": "",
        "tags": ["单品测算"],
        "isFavorite": false
      }
    ],
    "total": 100,
    "page": 1,
    "pageSize": 20
  }
}
```

### 2. 获取单个测算记录

**请求**
- **Method**: GET
- **URL**: `/calculations/:id`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "CALC_xxx",
    "name": "奥尔良鸡肉卷 - 单品测算",
    "type": "single",
    "params": {...},
    "result": {...},
    "notes": "",
    "tags": ["单品测算"],
    "isFavorite": false,
    "createdAt": 1700000000000,
    "updatedAt": 1700000000000
  }
}
```

### 3. 保存测算记录

**请求**
- **Method**: POST
- **URL**: `/calculations`
- **Body**:
```json
{
  "name": "奥尔良鸡肉卷 - 单品测算",
  "type": "single",
  "params": {
    "productId": "18559694209",
    "productName": "奥尔良鸡肉卷",
    "salePrice": 12.00,
    "costPrice": 8.50,
    "quantity": 1
  },
  "result": {
    "revenue": 12.00,
    "cost": 8.50,
    "profit": 3.50,
    "profitRate": 29.17,
    "channelCommission": 0,
    "actualRevenue": 12.00,
    "fixedCostAllocation": 0,
    "breakEvenPoint": 0,
    "breakEvenRevenue": 0,
    "safetyMargin": 0
  },
  "notes": "",
  "tags": ["单品测算"],
  "isFavorite": false
}
```

### 4. 更新测算记录

**请求**
- **Method**: PUT
- **URL**: `/calculations/:id`
- **Body**:
```json
{
  "name": "修改后的名称",
  "notes": "新的备注",
  "tags": ["单品测算", "重要"],
  "isFavorite": true
}
```

### 5. 删除测算记录

**请求**
- **Method**: DELETE
- **URL**: `/calculations/:id`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

### 6. 切换收藏状态

**请求**
- **Method**: PUT
- **URL**: `/calculations/:id/favorite`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "CALC_xxx",
    "isFavorite": true
  }
}
```

### 7. 导出测算记录

**请求**
- **Method**: GET
- **URL**: `/calculations/export`
- **Query参数**:
  - `type` (可选): 测算类型筛选
  - `startDate` (可选): 开始时间
  - `endDate` (可选): 结束时间

**响应**
- **Content-Type**: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- **Content-Disposition**: `attachment; filename="测算记录_2024-01-01.xlsx"`

### 8. 获取测算统计

**请求**
- **Method**: GET
- **URL**: `/calculations/statistics`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 100,
    "byType": {
      "single": 40,
      "combo": 30,
      "break_even": 15,
      "fixed_cost": 15
    },
    "favorites": 20
  }
}
```

---

## 六、抖音团购套餐接口 ⭐新增

### 1. 获取抖音套餐列表

**请求**
- **Method**: GET
- **URL**: `/douyin/packages`
- **Query参数**:
  - `keyword` (可选): 关键词搜索
  - `status` (可选): 商品状态
  - `channel` (可选): 投放渠道
  - `minPrice` (可选): 最低价格
  - `maxPrice` (可选): 最高价格
  - `page` (可选): 页码，默认1
  - `pageSize` (可选): 每页条数，默认20

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "DY_xxx",
        "name": "【超值】奥尔良鸡肉卷套餐",
        "platformCouponId": "7044173548193056772",
        "salePrice": 12.90,
        "originalPrice": 18.00,
        "promotionalPrice": 0,
        "stock": "已售券数: 100/库存: 1000",
        "channel": "仅线上售卖",
        "saleStartTime": "2024-01-01 00:00:00",
        "saleEndTime": "2024-12-31 23:59:59",
        "status": "在线",
        "merchantId": "123456",
        "merchantName": "不老基中国汉堡",
        "type": "团购",
        "storeCount": 1,
        "couponType": "平台券",
        "availableDays": "周一至周日",
        "unavailableDays": "",
        "availableHours": "00:00-23:59",
        "createdAt": 1700000000000,
        "updatedAt": 1700000000000,
        "linkedProducts": [
          {
            "productId": "18559694209",
            "productName": "奥尔良鸡肉卷",
            "quantity": 1,
            "unitCost": 5.20
          }
        ]
      }
    ],
    "total": 50,
    "page": 1,
    "pageSize": 20
  }
}
```

### 2. 获取单个抖音套餐

**请求**
- **Method**: GET
- **URL**: `/douyin/packages/:id`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "DY_xxx",
    "name": "【超值】奥尔良鸡肉卷套餐",
    "salePrice": 12.90,
    "channel": "仅线上售卖",
    "status": "在线",
    "linkedProducts": [...]
  }
}
```

### 3. 创建抖音套餐

**请求**
- **Method**: POST
- **URL**: `/douyin/packages`
- **Body**:
```json
{
  "id": "7044173548193056772",
  "name": "【超值】奥尔良鸡肉卷套餐",
  "salePrice": 12.90,
  "originalPrice": 18.00,
  "channel": "仅线上售卖",
  "status": "在线",
  "linkedProducts": []
}
```

### 4. 更新抖音套餐

**请求**
- **Method**: PUT
- **URL**: `/douyin/packages/:id`
- **Body**:
```json
{
  "name": "修改后的名称",
  "status": "下线"
}
```

### 5. 删除抖音套餐

**请求**
- **Method**: DELETE
- **URL**: `/douyin/packages/:id`

### 6. 关联本地产品

**请求**
- **Method**: POST
- **URL**: `/douyin/packages/:id/link-product`
- **Body**:
```json
{
  "productId": "18559694209",
  "productName": "奥尔良鸡肉卷",
  "quantity": 1,
  "unitCost": 5.20
}
```

### 7. 移除关联产品

**请求**
- **Method**: DELETE
- **URL**: `/douyin/packages/:id/link-product/:productId`

### 8. 计算套餐成本

**请求**
- **Method**: GET
- **URL**: `/douyin/packages/:id/cost`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "cost": 5.20,
    "profit": 7.70,
    "profitRate": 59.69
  }
}
```

### 9. 获取抖音套餐统计

**请求**
- **Method**: GET
- **URL**: `/douyin/packages/statistics`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 50,
    "online": 45,
    "offline": 5,
    "byChannel": {
      "live": 10,
      "online": 30,
      "all": 10
    }
  }
}
```

---

## 七、方案对比接口 ⭐新增

### 1. 获取对比方案列表

**请求**
- **Method**: GET
- **URL**: `/comparison/schemes`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": "SCHEME_xxx",
      "name": "方案A",
      "description": "单品测算 - 2024/01/01",
      "color": "#409EFF",
      "record": {
        "id": "CALC_xxx",
        "name": "奥尔良鸡肉卷 - 单品测算",
        "type": "single",
        "result": {
          "revenue": 12.00,
          "cost": 8.50,
          "profit": 3.50,
          "profitRate": 29.17
        }
      }
    }
  ]
}
```

### 2. 添加对比方案

**请求**
- **Method**: POST
- **URL**: `/comparison/schemes`
- **Body**:
```json
{
  "name": "方案A",
  "description": "单品测算",
  "recordId": "CALC_xxx"
}
```

### 3. 移除对比方案

**请求**
- **Method**: DELETE
- **URL**: `/comparison/schemes/:id`

### 4. 清空对比方案

**请求**
- **Method**: DELETE
- **URL**: `/comparison/schemes`

---

## 七、用户/设置接口

### 1. 获取当前操作人

**请求**
- **Method**: GET
- **URL**: `/user/current`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": "管理员"
}
```

### 2. 设置当前操作人

**请求**
- **Method**: PUT
- **URL**: `/user/current`
- **Body**:
```json
{
  "name": "张三"
}
```

---

## 八、缓存管理接口 ⭐新增

### 1. 获取缓存统计

**请求**
- **Method**: GET
- **URL**: `/cache/stats`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "hits": 150,
    "misses": 30,
    "keys": 5,
    "hitRate": "83.33%"
  }
}
```

### 2. 清除指定模式缓存

**请求**
- **Method**: POST
- **URL**: `/cache/clear`
- **Body**:
```json
{
  "pattern": "/api/materials"
}
```

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "cleared": 3
  }
}
```

### 3. 清空所有缓存

**请求**
- **Method**: POST
- **URL**: `/cache/clear-all`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "cleared": 10
  }
}
```

---

## 九、数据模型

### 原料档案 (Material)

```typescript
interface Material {
  id: string              // 物料编码
  name: string            // 物料名称
  category: string        // 分类
  unit: string            // 单位（用户自定义，如：g、kg、个、升、毫升等）
  purchasePrice: number   // 采购单价（元）- 自动计算或手动输入
  yieldRate: number       // 出成率
  supplier?: string       // 供应商
  remark?: string         // 备注
  bulkPurchasePrice: number  // 整件采购价（元）⭐新增
  bulkQuantity: number       // 整件数量 ⭐新增
  bulkUnit: string           // 整件单位（用户自定义，如：箱、袋、桶、件等）⭐新增
  priceCalcMode: 'auto' | 'manual'  // 计算模式：auto自动计算，manual手动输入 ⭐新增
  createdAt: number       // 创建时间
  updatedAt: number       // 更新时间
}
```

### 采购价格变更历史 (MaterialPriceHistory) ⭐新增

```typescript
interface MaterialPriceHistory {
  id: string              // 记录ID
  timestamp: number       // 变更时间戳
  operator: string        // 操作人
  materialId: string      // 原料ID
  materialName: string    // 原料名称
  oldBulkPurchasePrice: number   // 变更前整件采购价
  newBulkPurchasePrice: number   // 变更后整件采购价
  oldBulkQuantity: number        // 变更前整件数量
  newBulkQuantity: number        // 变更后整件数量
  oldPurchasePrice: number       // 变更前采购单价
  newPurchasePrice: number       // 变更后采购单价
}
```

### 产品配方 (Product)

```typescript
interface Product {
  id: string              // 产品ID
  name: string            // 产品名称
  category: string        // 分类
  materials: ProductMaterial[]  // 配方明细
  unitCost: number        // 单位成本
  isActive: boolean       // 是否启用
  createdAt: number
  updatedAt: number
}

interface ProductMaterial {
  materialId: string      // 原料ID
  materialName: string    // 原料名称
  netQuantity: number     // 净料量
  grossQuantity: number   // 毛料量
  isCostReference: boolean // 是否计为参考成本
}
```

### 操作日志 (OperationLog)

```typescript
interface OperationLog {
  id: string
  timestamp: number
  operator: string
  type: 'create' | 'update' | 'delete' | 'import' | 'export'
  targetType: 'material' | 'product' | 'system' | 'calculation'
  targetId?: string
  targetName?: string
  description: string
}
```

### 抖音团购套餐 (DouyinPackage) ⭐新增

```typescript
interface DouyinPackage {
  id: string              // 商品ID
  name: string            // 商品名称
  platformCouponId: string // 商家平台券ID
  salePrice: number       // 售价
  originalPrice: number   // 原价
  promotionalPrice: number // 促销价
  stock: string           // 库存状态
  channel: string         // 投放渠道
  saleStartTime: string   // 售卖开始时间
  saleEndTime: string     // 售卖结束时间
  status: string          // 商品状态
  merchantId: string      // 归属户ID
  merchantName: string    // 归属户名称
  type: string            // 商品类型
  storeCount: number      // 适用门店数
  couponType: string      // 券码类型
  availableDays: string   // 可用日期
  unavailableDays: string // 不可用日期
  availableHours: string  // 每日可用时段
  createdAt: number
  updatedAt: number
  linkedProducts: DouyinPackageProduct[] // 关联的本地产品
}

interface DouyinPackageProduct {
  productId: string       // 本地产品ID
  productName: string     // 本地产品名称
  quantity: number        // 数量
  unitCost: number        // 单位成本
}
```

### 测算记录 (CalculationRecord) ⭐新增

```typescript
interface CalculationRecord {
  id: string
  name: string
  type: 'single' | 'combo' | 'douyin' | 'break_even' | 'fixed_cost'  // 新增douyin类型
  createdAt: number
  updatedAt: number
  params: SingleParams | ComboParams | DouyinParams | BreakEvenParams | FixedCostParams
  result: CalculationResult
  notes?: string
  tags?: string[]
  isFavorite: boolean
}

// 单品测算参数
interface SingleParams {
  productId: string
  productName: string
  salePrice: number
  costPrice: number
  quantity: number
}

// 套餐测算参数
interface ComboParams {
  name: string
  items: ComboItem[]
  channel: ChannelConfig
  salePrice: number
}

interface ComboItem {
  productId: string
  productName: string
  quantity: number
  unitPrice: number
  unitCost: number
}

// 抖音团购测算参数 ⭐新增
interface DouyinParams {
  packageId: string
  packageName: string
  salePrice: number
  cost: number
  commissionRate: number
  channel: string
  linkedProducts: DouyinPackageProduct[]
}

// 盈亏平衡参数
interface BreakEvenParams {
  fixedCosts: FixedCostItem[]
  variableCostPerUnit: number
  salePricePerUnit: number
  targetPeriod: 'daily' | 'monthly'
}

// 固定成本分摊参数
interface FixedCostParams {
  fixedCosts: FixedCostItem[]
  dailySalesVolume: number
  targetPeriod: 'daily' | 'monthly'
}

interface FixedCostItem {
  id: string
  name: string
  amount: number
  period: 'daily' | 'monthly' | 'yearly'
}

// 渠道配置
interface ChannelConfig {
  type: 'meituan' | 'eleme' | 'douyin' | 'offline' | 'other'
  name: string
  commissionRate: number
  deliveryFee: number
  packagingFee: number
}

// 测算结果
interface CalculationResult {
  revenue: number
  cost: number
  profit: number
  profitRate: number
  channelCommission: number
  actualRevenue: number
  fixedCostAllocation: number
  breakEvenPoint: number
  breakEvenRevenue: number
  safetyMargin: number
}
```

### 方案对比 (CalculationScheme) ⭐新增

```typescript
interface CalculationScheme {
  id: string
  name: string
  description?: string
  color: string
  record: CalculationRecord
}
```

---

## 九、错误码说明

| 错误码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 403 | 禁止访问 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

---

## 八、数据库设计建议

### 表结构

```sql
-- 原料表
CREATE TABLE materials (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  unit VARCHAR(20) NOT NULL,                            -- 单位（用户自定义）
  purchase_price DECIMAL(10,4) NOT NULL DEFAULT 0,      -- 采购单价（元）
  yield_rate DECIMAL(5,2) NOT NULL DEFAULT 100,
  supplier VARCHAR(100),
  remark TEXT,
  bulk_purchase_price DECIMAL(10,2) NOT NULL DEFAULT 0, -- 整件采购价（元）
  bulk_quantity DECIMAL(10,2) NOT NULL DEFAULT 0,       -- 整件数量
  bulk_unit VARCHAR(20) DEFAULT '件',                   -- 整件单位（用户自定义）⭐新增
  price_calc_mode VARCHAR(10) DEFAULT 'auto',           -- 计算模式：auto/manual ⭐新增
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

-- 产品表
CREATE TABLE products (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  unit_cost DECIMAL(10,4) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

-- 产品配方明细表
CREATE TABLE product_materials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id VARCHAR(50) NOT NULL,
  material_id VARCHAR(50) NOT NULL,
  material_name VARCHAR(100) NOT NULL,
  net_quantity DECIMAL(10,4) NOT NULL,
  gross_quantity DECIMAL(10,4) NOT NULL,
  is_cost_reference BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (material_id) REFERENCES materials(id)
);

-- 操作日志表
CREATE TABLE operation_logs (
  id VARCHAR(100) PRIMARY KEY,
  timestamp BIGINT NOT NULL,
  operator VARCHAR(50) NOT NULL,
  type VARCHAR(20) NOT NULL,
  target_type VARCHAR(20) NOT NULL,
  target_id VARCHAR(50),
  target_name VARCHAR(100),
  description TEXT NOT NULL,
  details JSON
);

-- 导入历史表
CREATE TABLE import_history (
  id VARCHAR(100) PRIMARY KEY,
  timestamp BIGINT NOT NULL,
  operator VARCHAR(50) NOT NULL,
  file_name VARCHAR(200) NOT NULL,
  material_count INT NOT NULL DEFAULT 0,
  product_count INT NOT NULL DEFAULT 0,
  import_mode VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL,
  errors JSON
);

-- 测算记录表 ⭐新增
CREATE TABLE calculation_records (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  type VARCHAR(20) NOT NULL,  -- single/combo/douyin/break_even/fixed_cost
  params JSON NOT NULL,
  result JSON NOT NULL,
  notes TEXT,
  tags JSON,
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

-- 方案对比表 ⭐新增
CREATE TABLE comparison_schemes (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description VARCHAR(500),
  color VARCHAR(20) NOT NULL,
  record_id VARCHAR(100) NOT NULL,
  created_at BIGINT NOT NULL,
  FOREIGN KEY (record_id) REFERENCES calculation_records(id)
);

-- 抖音团购套餐表 ⭐新增
CREATE TABLE douyin_packages (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  platform_coupon_id VARCHAR(100),
  sale_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  original_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  promotional_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  stock VARCHAR(100),
  channel VARCHAR(50),
  sale_start_time VARCHAR(50),
  sale_end_time VARCHAR(50),
  status VARCHAR(20),
  merchant_id VARCHAR(100),
  merchant_name VARCHAR(100),
  type VARCHAR(50),
  store_count INT DEFAULT 0,
  coupon_type VARCHAR(50),
  available_days VARCHAR(100),
  unavailable_days VARCHAR(100),
  available_hours VARCHAR(100),
  linked_products JSON,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

-- 抖音导入历史表 ⭐新增
CREATE TABLE douyin_import_history (
  id VARCHAR(100) PRIMARY KEY,
  timestamp BIGINT NOT NULL,
  operator VARCHAR(50) NOT NULL,
  file_name VARCHAR(200) NOT NULL,
  package_count INT NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL,
  errors JSON
);

-- 采购价格变更历史表 ⭐新增
CREATE TABLE material_price_history (
  id VARCHAR(100) PRIMARY KEY,
  timestamp BIGINT NOT NULL,
  operator VARCHAR(50) NOT NULL,
  material_id VARCHAR(50) NOT NULL,
  material_name VARCHAR(100) NOT NULL,
  old_bulk_purchase_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  new_bulk_purchase_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  old_bulk_quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
  new_bulk_quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
  old_purchase_price DECIMAL(10,4) NOT NULL DEFAULT 0,
  new_purchase_price DECIMAL(10,4) NOT NULL DEFAULT 0,
  FOREIGN KEY (material_id) REFERENCES materials(id)
);

-- 原料分类表 ⭐新增
CREATE TABLE material_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_value VARCHAR(50) NOT NULL UNIQUE,
  category_label VARCHAR(100) NOT NULL,
  sort_order INT DEFAULT 0,
  created_at BIGINT NOT NULL DEFAULT 0
);
```

---

## 十、AI智能套餐接口 ⭐新增

### 1. 获取数据摘要

**请求**
- **Method**: GET
- **URL**: `/ai/data-summary`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "materialCount": 150,
    "productCount": 45,
    "lastUpdated": 1700000000000
  }
}
```

### 2. 生成套餐搭配建议

**请求**
- **Method**: POST
- **URL**: `/ai/generate-package`
- **Body**:
```json
{
  "constraints": {
    "targetPrice": 25.00,
    "minProfitRate": 30,
    "servings": 1,
    "requirements": "清淡口味，适合午餐",
    "tastePreference": "清淡",
    "categoryFilter": ["wrap", "snack"]
  }
}
```

**说明**:
- `targetPrice`: 目标售价（元）
- `minProfitRate`: 最低毛利率（%）
- `servings`: 套餐人数，默认1
- `requirements`: 特殊要求描述
- `tastePreference`: 口味偏好
- `categoryFilter`: 产品分类筛选（可选）
- 接口带有限流保护，每分钟最多10次调用

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "packageName": "清爽午餐套餐",
    "description": "适合午餐的清淡搭配，营养均衡",
    "products": [
      {
        "productId": "18559694209",
        "productName": "奥尔良鸡肉卷",
        "quantity": 1,
        "unitCost": 5.20
      },
      {
        "productId": "18559694210",
        "productName": "蔬菜沙拉",
        "quantity": 1,
        "unitCost": 3.50
      }
    ],
    "totalCost": 8.70,
    "suggestedPrice": 18.00,
    "profitRate": 51.67,
    "reasoning": "鸡肉卷提供蛋白质，蔬菜沙拉补充维生素，搭配合理，成本可控，建议售价18元，毛利率51.67%，符合午餐消费场景。"
  }
}
```

**错误响应**:
```json
{
  "code": 429,
  "message": "请求过于频繁，请稍后再试"
}
```

### 3. 获取AI生成历史

**请求**
- **Method**: GET
- **URL**: `/ai/package-history`
- **Query参数**:
  - `page` (可选): 页码，默认1
  - `pageSize` (可选): 每页条数，默认20

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "AI_PKG_xxx",
        "timestamp": 1700000000000,
        "constraints": {
          "targetPrice": 25.00,
          "minProfitRate": 30
        },
        "result": {
          "packageName": "清爽午餐套餐",
          "totalCost": 8.70,
          "suggestedPrice": 18.00,
          "profitRate": 51.67
        }
      }
    ],
    "total": 10,
    "page": 1,
    "pageSize": 20
  }
}
```

---

## 十一、对话式AI套餐接口 ⭐新增

基于 DeepSeek AI 的多轮对话式套餐生成系统，支持上下文记忆、实时数据查询和自然语言交互。

### 1. 创建对话会话

**请求**
- **Method**: POST
- **URL**: `/ai/chat/session`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "sessionId": "CHAT_abc123xyz",
    "createdAt": 1700000000000,
    "status": "active"
  }
}
```

### 2. 发送消息（SSE流式响应）

**请求**
- **Method**: POST
- **URL**: `/ai/chat/:sessionId/message`
- **Body**:
```json
{
  "message": "帮我推荐一个适合午餐的套餐，价格在20元左右"
}
```

**响应**（SSE 流式格式）:
```
event: message
data: {"type": "text", "content": "根据"}

event: message
data: {"type": "text", "content": "您的需求"}

event: message
data: {"type": "text", "content": "，我为您推荐"}

event: package
data: {"type": "package", "content": {"packageName": "午餐超值套餐", "products": [...], "totalCost": 8.5, "suggestedPrice": 19.9, "profitRate": 57.3}}

event: done
data: {"type": "done"}
```

**说明**:
- 使用 Server-Sent Events (SSE) 实现流式响应
- 支持多轮对话，AI 会记住上下文
- AI 会自动查询数据库获取热销产品、时段数据等信息
- 响应中包含文本内容和套餐卡片数据

**事件类型**:
| 事件 | 说明 |
|------|------|
| `message` | 文本消息片段 |
| `package` | 套餐推荐卡片 |
| `done` | 响应完成 |
| `error` | 错误信息 |

### 3. 获取对话历史

**请求**
- **Method**: GET
- **URL**: `/ai/chat/:sessionId/history`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "sessionId": "CHAT_abc123xyz",
    "messages": [
      {
        "role": "user",
        "content": "帮我推荐一个适合午餐的套餐",
        "timestamp": 1700000000000
      },
      {
        "role": "assistant",
        "content": "根据您的需求，我为您推荐以下套餐...",
        "timestamp": 1700000001000,
        "package": {
          "packageName": "午餐超值套餐",
          "products": [...],
          "totalCost": 8.5,
          "suggestedPrice": 19.9,
          "profitRate": 57.3
        }
      }
    ],
    "context": {
      "targetPrice": 20,
      "tastePreference": "午餐",
      "servings": 1
    }
  }
}
```

### 4. 获取当前套餐方案

**请求**
- **Method**: GET
- **URL**: `/ai/chat/:sessionId/package`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "packageName": "午餐超值套餐",
    "products": [
      {
        "productId": "18559694209",
        "productName": "奥尔良鸡肉卷",
        "quantity": 1,
        "unitCost": 5.20
      },
      {
        "productId": "18559694210",
        "productName": "可乐(中)",
        "quantity": 1,
        "unitCost": 2.00
      }
    ],
    "totalCost": 7.20,
    "suggestedPrice": 19.90,
    "profitRate": 63.82,
    "reasoning": "鸡肉卷是热销单品，搭配饮品组成套餐，毛利率达到63.82%"
  }
}
```

### 5. 清空会话

**请求**
- **Method**: POST
- **URL**: `/ai/chat/:sessionId/clear`

**响应**
```json
{
  "code": 200,
  "message": "会话已清空",
  "data": {
    "sessionId": "CHAT_abc123xyz",
    "clearedAt": 1700000000000
  }
}
```

### 6. 删除会话

**请求**
- **Method**: DELETE
- **URL**: `/ai/chat/:sessionId`

**响应**
```json
{
  "code": 200,
  "message": "会话已删除",
  "data": null
}
```

### 7. 获取对话统计

**请求**
- **Method**: GET
- **URL**: `/ai/chat-stats`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "totalSessions": 10,
    "activeSessions": 3,
    "totalMessages": 45,
    "avgMessagesPerSession": 4.5
  }
}
```

---

## 十二、AI相关数据模型

### AI套餐生成记录 (AIPackageHistory)

```typescript
interface AIPackageHistory {
  id: string              // 记录ID
  timestamp: number       // 生成时间戳
  operator: string        // 操作人
  constraints: {
    targetPrice: number
    minProfitRate: number
    servings: number
    requirements?: string
    tastePreference?: string
  }
  result: {
    packageName: string
    description: string
    products: AIRecommendedProduct[]
    totalCost: number
    suggestedPrice: number
    profitRate: number
    reasoning: string
  }
  isAdopted: boolean      // 是否被采纳
  adoptedPackageId?: string // 采纳后创建的套餐ID
}

interface AIRecommendedProduct {
  productId: string
  productName: string
  quantity: number
  unitCost: number
}
```

### 对话会话 (ChatSession) ⭐新增

```typescript
interface ChatSession {
  id: string              // 会话ID，格式：CHAT_xxx
  createdAt: number       // 创建时间戳
  updatedAt: number       // 最后更新时间
  status: 'active' | 'closed' | 'expired'  // 会话状态
  messages: ChatMessage[] // 消息列表
  context: ChatContext    // 对话上下文
  currentPackage?: AIGeneratedPackage  // 当前生成的套餐方案
}

interface ChatMessage {
  id: string              // 消息ID
  role: 'user' | 'assistant' | 'system'  // 角色
  content: string         // 消息内容
  timestamp: number       // 时间戳
  package?: AIGeneratedPackage  // 关联的套餐（AI回复时）
  intent?: UserIntent     // 用户意图（AI分析结果）
}

interface ChatContext {
  targetPrice?: number           // 目标价格
  minProfitRate?: number         // 最低毛利率
  servings?: number              // 套餐人数
  tastePreference?: string       // 口味偏好
  categoryFilter?: string[]      // 分类筛选
  requirements?: string[]        // 其他需求
  lastRecommendedProducts?: string[]  // 上次推荐的产品ID
}

interface UserIntent {
  type: 'generate_package' | 'modify_package' | 'query_info' | 'general_chat'
  constraints: {
    targetPrice?: number
    minProfitRate?: number
    servings?: number
    tastePreference?: string
    categoryFilter?: string[]
    requirements?: string[]
  }
}

interface AIGeneratedPackage {
  packageName: string
  description?: string
  products: AIRecommendedProduct[]
  totalCost: number
  suggestedPrice: number
  profitRate: number
  reasoning: string
}
```

### AI销售数据洞察 (AISalesInsight) ⭐新增

```typescript
interface AISalesInsight {
  totalOrders: number           // 总订单数
  totalRevenue: number          // 总销售额
  avgOrderValue: number         // 平均客单价
  hotProducts: HotProduct[]     // 热销产品
  timeSlotAnalysis: TimeSlotData[]  // 时段分析
  priceRangeAnalysis: PriceRangeData[]  // 价格区间分析
}

interface HotProduct {
  productId: string
  productName: string
  orderCount: number
  revenue: number
  percentage: number  // 占总订单百分比
}

interface TimeSlotData {
  slot: string        // 时段，如 "11:00-14:00"
  orderCount: number
  percentage: number
}

interface PriceRangeData {
  range: string       // 价格区间，如 "10-15元"
  orderCount: number
  percentage: number
}
```

---

## 十二、前端组件接口 ⭐新增

### 1. 帮助文档组件

#### HelpDialog 组件

**Props**:
```typescript
interface HelpDialogProps {
  modelValue: boolean    // 控制弹窗显示/隐藏
  pageKey: string        // 页面标识，用于显示对应帮助内容
}
```

**支持的页面标识**:
| pageKey | 对应页面 | 说明 |
|---------|----------|------|
| `home` | 首页概览 | 首页仪表盘功能说明 |
| `materials` | 原料档案 | 原料管理功能说明 |
| `products` | 产品配方 | 产品配方管理说明 |
| `calculator` | 毛利测算 | 毛利测算工具使用指南 |
| `ai-package` | AI智能套餐 | AI套餐搭配功能说明 |
| `douyin` | 抖音团购 | 抖音团购管理说明 |
| `logs` | 操作日志 | 操作日志查看说明 |
| `settings` | 系统设置 | 系统设置功能说明 |

**使用示例**:
```vue
<template>
  <HelpDialog v-model="helpVisible" page-key="materials" />
</template>

<script setup>
import { ref } from 'vue'
import HelpDialog from '@/components/HelpDialog.vue'

const helpVisible = ref(false)
</script>
```

**组件特性**:
- **左侧导航栏**: 展示所有功能模块的导航菜单，支持点击切换
- **内容区域**: 右侧显示选中功能的详细帮助文档
- **自动定位**: 打开弹窗时自动定位到当前页面对应的帮助内容
- **响应式设计**: 移动端适配，小屏幕下导航栏变为横向滚动

**帮助内容结构**:
```typescript
interface HelpSection {
  title?: string        // 章节标题
  icon?: string         // Element Plus 图标名称
  description?: string  // 章节描述
  items?: HelpItem[]    // 列表项
  tips?: string         // 提示信息
}

interface HelpItem {
  label?: string        // 项目标签
  text: string          // 项目内容
}
```

**交互说明**:
1. 点击顶部导航栏的帮助按钮，弹窗打开并显示当前页面的帮助文档
2. 在弹窗左侧导航栏点击其他功能，可切换查看对应功能的帮助文档
3. 点击"我知道了"按钮或关闭弹窗，帮助文档关闭

---

## 十三、用户认证接口 ⭐新增

### 1. 用户登录

**请求**
- **Method**: POST
- **URL**: `/auth/login`
- **Body**:
```json
{
  "username": "admin",
  "password": "admin"
}
```

**说明**:
- 默认管理员账号: `admin`
- 默认密码: `admin`
- 登录成功后返回 token，前端存储到 localStorage

**响应**
```json
{
  "code": 200,
  "message": "登录成功",
  "data": {
    "token": "mock_token_1234567890",
    "userInfo": {
      "username": "admin",
      "role": "admin"
    }
  }
}
```

**错误响应**:
```json
{
  "code": 401,
  "message": "用户名或密码错误"
}
```

### 2. 用户登出

**请求**
- **Method**: POST
- **URL**: `/auth/logout`
- **Headers**: `Authorization: Bearer {token}`

**响应**
```json
{
  "code": 200,
  "message": "登出成功",
  "data": null
}
```

### 3. 获取当前用户信息

**请求**
- **Method**: GET
- **URL**: `/auth/user`
- **Headers**: `Authorization: Bearer {token}`

**响应**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "username": "admin",
    "role": "admin"
  }
}
```

### 4. 检查登录状态

**请求**
- **Method**: GET
- **URL**: `/auth/check`
- **Headers**: `Authorization: Bearer {token}`

**响应**
```json
{
  "code": 200,
  "message": "已登录",
  "data": {
    "isLoggedIn": true,
    "username": "admin"
  }
}
```

---

## 十四、用户认证数据模型 ⭐新增

### 用户信息 (UserInfo)

```typescript
interface UserInfo {
  username: string      // 用户名
  role: string          // 角色：admin/user
}
```

### 登录请求 (LoginRequest)

```typescript
interface LoginRequest {
  username: string      // 用户名
  password: string      // 密码
}
```

### 登录响应 (LoginResponse)

```typescript
interface LoginResponse {
  token: string         // 认证令牌
  userInfo: UserInfo    // 用户信息
}
```

---

## 前端实现说明 ⭐新增

### 登录功能前端实现

**状态管理** (`src/stores/auth.ts`):
- 使用 Pinia 管理登录状态
- 支持状态持久化（localStorage）
- 提供 login、logout、checkAuth 方法

**路由守卫** (`src/router/index.ts`):
- 所有业务页面添加 `requiresAuth: true` 标记
- 未登录用户访问受保护页面时自动跳转到登录页
- 已登录用户访问登录页时自动跳转到首页

**登录页面** (`src/views/LoginView.vue`):
- 美观的登录界面设计
- 表单验证功能
- 支持回车键登录
- 显示默认账号密码提示

**退出登录** (`src/App.vue`):
- 顶部导航栏显示当前用户名
- 下拉菜单提供退出登录选项
- 退出前显示确认对话框

---

**文档版本**: v2.1
**更新日期**: 2026-03-13
**前端版本**: 对应前端 v2.0.0

**更新记录**:
- v2.1 (2026-03-13): 新增对话式AI套餐接口
  - 新增创建对话会话接口 `/ai/chat/session`
  - 新增发送消息接口 `/ai/chat/:sessionId/message`（SSE流式响应）
  - 新增获取对话历史接口 `/ai/chat/:sessionId/history`
  - 新增获取当前套餐方案接口 `/ai/chat/:sessionId/package`
  - 新增清空会话接口 `/ai/chat/:sessionId/clear`
  - 新增删除会话接口 `/ai/chat/:sessionId`
  - 新增获取对话统计接口 `/ai/chat-stats`
  - 新增对话会话数据模型定义
  - 新增AI销售数据洞察数据模型定义
  - 集成DeepSeek AI实现多轮对话和上下文记忆
- v2.0 (2026-03-10): 新增用户认证接口
  - 新增用户登录接口 `/auth/login`
  - 新增用户登出接口 `/auth/logout`
  - 新增获取当前用户信息接口 `/auth/user`
  - 新增检查登录状态接口 `/auth/check`
  - 新增用户认证数据模型定义
  - 新增前端实现说明
- v1.9 (2026-03-10): 新增前端帮助文档组件接口说明
  - 新增 HelpDialog 组件 Props 定义
  - 新增支持的页面标识列表
  - 新增帮助内容数据结构定义
  - 新增组件使用示例
- v1.8 (2026-03-10): 新增AI智能套餐接口
  - 新增获取数据摘要接口 `/ai/data-summary`
  - 新增生成套餐搭配建议接口 `/ai/generate-package`
  - 新增获取AI生成历史接口 `/ai/package-history`
  - 集成DeepSeek API实现智能套餐搭配
  - 添加API限流保护机制（每分钟10次）
  - 新增AI相关数据模型定义
- v1.7 (2026-03-10): 新增分类管理功能
  - 新增获取分类列表接口 `/materials/categories`
  - 新增保存分类列表接口 `/materials/categories`
  - 支持用户自定义分类名称和添加新分类
  - 分类数据同步保存到后端数据库
  - 前端增加分类管理对话框
- v1.6 (2026-03-10): 新增批量修改原料分类功能
  - 新增批量修改原料分类接口 `/materials/batch-update-category`
  - 支持多选原料批量修改分类
  - 前端增加批量选择功能和批量操作UI
- v1.5 (2026-03-10): 新增缓存管理机制
  - 新增缓存管理接口（统计、清除、清空）
  - 原料/产品列表接口添加5分钟缓存
  - 抖音套餐列表接口添加3分钟缓存
  - 数据修改时自动清除相关缓存
  - 新增缓存中间件实现
- v1.4 (2026-03-09): 优化物料采购价格计算功能
  - 新增整件单位字段（bulkUnit），支持用户自定义单位
  - 新增计算模式字段（priceCalcMode），支持自动计算和手动输入双模式
  - 新增切换计算模式接口 `/materials/:id/toggle-calc-mode`
  - 优化单位计算功能，支持多种计量单位灵活配置
  - 更新数据模型和数据库表结构
- v1.3 (2026-03-09): 新增物料采购价格计算与管理功能
  - 新增整件采购价、整件数量字段
  - 新增采购单价自动计算功能
  - 新增采购价格变更历史记录功能
  - 新增价格变更历史查询接口
  - 新增采购单价计算接口
- v1.2 (2026-03-08): 新增抖音团购套餐接口、数据模型和数据库表
- v1.1 (2026-03-08): 新增测算记录接口、方案对比接口
- v1.0 (2026-03-08): 初始版本
