const express = require('express');
const router = express.Router();
const { Material, MaterialPriceHistory } = require('../models');
const { sequelize } = require('../models');

// 辅助函数：将数据库返回的数据转换为前端格式（驼峰命名）
const formatMaterial = (material) => {
  if (!material) return null;
  const data = material.toJSON ? material.toJSON() : material;
  return {
    id: data.id,
    name: data.name,
    category: data.category,
    unit: data.unit,
    purchasePrice: parseFloat(data.purchasePrice || data.purchase_price || 0),
    yieldRate: parseFloat(data.yieldRate || data.yield_rate || 100),
    supplier: data.supplier,
    remark: data.remark,
    bulkPurchasePrice: parseFloat(data.bulkPurchasePrice || data.bulk_purchase_price || 0),
    bulkQuantity: parseFloat(data.bulkQuantity || data.bulk_quantity || 0),
    bulkUnit: data.bulkUnit || data.bulk_unit || '件',
    priceCalcMode: data.priceCalcMode || data.price_calc_mode || 'auto',
    createdAt: data.createdAt ? new Date(data.createdAt).getTime() : Date.now(),
    updatedAt: data.updatedAt ? new Date(data.updatedAt).getTime() : Date.now()
  };
};

// 辅助函数：验证原料数据
const validateMaterial = (data, isUpdate = false) => {
  const errors = [];

  // 验证整件数量（仅在自动计算模式或创建时验证）
  const calcMode = data.priceCalcMode || 'auto';
  if (calcMode === 'auto') {
    if (!isUpdate || data.bulkQuantity !== undefined) {
      const bulkQuantity = parseFloat(data.bulkQuantity);
      if (isNaN(bulkQuantity) || bulkQuantity <= 0) {
        errors.push('自动计算模式下，整件数量必须大于0');
      }
    }
  }

  // 验证整件采购价
  if (!isUpdate || data.bulkPurchasePrice !== undefined) {
    const bulkPurchasePrice = parseFloat(data.bulkPurchasePrice);
    if (isNaN(bulkPurchasePrice) || bulkPurchasePrice < 0) {
      errors.push('整件采购价不能为负数');
    }
  }

  // 验证采购单价（手动模式下必须提供）
  if (calcMode === 'manual') {
    if (!isUpdate || data.purchasePrice !== undefined) {
      const purchasePrice = parseFloat(data.purchasePrice);
      if (isNaN(purchasePrice) || purchasePrice < 0) {
        errors.push('手动输入模式下，采购单价不能为负数');
      }
    }
  }

  // 验证整件单位
  if (data.bulkUnit !== undefined && data.bulkUnit !== null) {
    if (typeof data.bulkUnit !== 'string' || data.bulkUnit.trim() === '') {
      errors.push('整件单位不能为空');
    }
  }

  return errors;
};

// 辅助函数：计算采购单价
const calculatePurchasePrice = (bulkPurchasePrice, bulkQuantity) => {
  const bulkPrice = parseFloat(bulkPurchasePrice || 0);
  const quantity = parseFloat(bulkQuantity || 0);

  if (quantity > 0) {
    return Number((bulkPrice / quantity).toFixed(4));
  }
  return 0;
};

// 辅助函数：记录价格变更历史
const recordPriceHistory = async (materialId, materialName, oldData, newData, operator) => {
  try {
    // 检查价格是否有变化
    const hasPriceChange =
      oldData.bulkPurchasePrice !== newData.bulkPurchasePrice ||
      oldData.bulkQuantity !== newData.bulkQuantity ||
      oldData.purchasePrice !== newData.purchasePrice ||
      oldData.bulkUnit !== newData.bulkUnit;

    if (!hasPriceChange) return;

    await MaterialPriceHistory.create({
      id: `PH_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      operator: operator || '系统',
      materialId,
      materialName,
      oldBulkPurchasePrice: oldData.bulkPurchasePrice || 0,
      newBulkPurchasePrice: newData.bulkPurchasePrice || 0,
      oldBulkQuantity: oldData.bulkQuantity || 0,
      newBulkQuantity: newData.bulkQuantity || 0,
      oldPurchasePrice: oldData.purchasePrice || 0,
      newPurchasePrice: newData.purchasePrice || 0
    });
  } catch (error) {
    console.error('记录价格变更历史失败:', error);
  }
};

// 获取所有原料
router.get('/', async (req, res) => {
  try {
    const { category, keyword, sortField, sortOrder } = req.query;
    const where = {};

    if (category) where.category = category;
    if (keyword) {
      where.name = { [require('sequelize').Op.like]: `%${keyword}%` };
    }

    const order = [];
    if (sortField) {
      const fieldMap = {
        'bulkPurchasePrice': 'bulk_purchase_price',
        'bulkQuantity': 'bulk_quantity',
        'bulkUnit': 'bulk_unit',
        'priceCalcMode': 'price_calc_mode',
        'purchasePrice': 'purchase_price',
        'yieldRate': 'yield_rate',
        'createdAt': 'created_at',
        'updatedAt': 'updated_at'
      };
      const dbField = fieldMap[sortField] || sortField;
      order.push([dbField, sortOrder === 'desc' ? 'DESC' : 'ASC']);
    }

    const materials = await Material.findAll({ where, order });
    res.json({ code: 200, data: materials.map(formatMaterial) });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取单个原料
router.get('/:id', async (req, res) => {
  try {
    const material = await Material.findByPk(req.params.id);
    if (!material) {
      return res.status(404).json({ code: 404, message: '原料不存在' });
    }
    res.json({ code: 200, data: formatMaterial(material) });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 创建原料
router.post('/', async (req, res) => {
  try {
    const data = req.body;

    // 设置默认值
    if (!data.priceCalcMode) {
      data.priceCalcMode = 'auto';
    }
    if (!data.bulkUnit) {
      data.bulkUnit = '件';
    }

    // 数据验证
    const validationErrors = validateMaterial(data);
    if (validationErrors.length > 0) {
      return res.status(400).json({ code: 400, message: validationErrors.join('; ') });
    }

    // 根据计算模式处理采购单价
    if (data.priceCalcMode === 'auto') {
      // 自动计算模式：根据整件采购价和整件数量计算
      if (data.bulkPurchasePrice !== undefined && data.bulkQuantity !== undefined) {
        data.purchasePrice = calculatePurchasePrice(data.bulkPurchasePrice, data.bulkQuantity);
      }
    }
    // 手动模式下，直接使用用户输入的purchasePrice

    const material = await Material.create(data);

    // 记录价格变更历史
    await recordPriceHistory(
      data.id,
      data.name,
      { bulkPurchasePrice: 0, bulkQuantity: 0, purchasePrice: 0, bulkUnit: '' },
      {
        bulkPurchasePrice: data.bulkPurchasePrice || 0,
        bulkQuantity: data.bulkQuantity || 0,
        purchasePrice: data.purchasePrice || 0,
        bulkUnit: data.bulkUnit || '件'
      },
      req.body.operator || '系统'
    );

    res.json({ code: 200, data: formatMaterial(material) });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 更新原料
router.put('/:id', async (req, res) => {
  try {
    const material = await Material.findByPk(req.params.id);
    if (!material) {
      return res.status(404).json({ code: 404, message: '原料不存在' });
    }

    const data = req.body;

    // 数据验证
    const validationErrors = validateMaterial(data, true);
    if (validationErrors.length > 0) {
      return res.status(400).json({ code: 400, message: validationErrors.join('; ') });
    }

    // 保存旧数据用于历史记录
    const oldData = {
      bulkPurchasePrice: parseFloat(material.bulkPurchasePrice || material.bulk_purchase_price || 0),
      bulkQuantity: parseFloat(material.bulkQuantity || material.bulk_quantity || 0),
      purchasePrice: parseFloat(material.purchasePrice || material.purchase_price || 0),
      bulkUnit: material.bulkUnit || material.bulk_unit || '件',
      priceCalcMode: material.priceCalcMode || material.price_calc_mode || 'auto'
    };

    // 确定新的计算模式
    const newCalcMode = data.priceCalcMode || oldData.priceCalcMode;

    // 根据计算模式处理采购单价
    if (newCalcMode === 'auto') {
      // 自动计算模式：如果更新了整件采购价或整件数量，重新计算
      if (data.bulkPurchasePrice !== undefined || data.bulkQuantity !== undefined) {
        const newBulkPrice = data.bulkPurchasePrice !== undefined ? data.bulkPurchasePrice : oldData.bulkPurchasePrice;
        const newBulkQuantity = data.bulkQuantity !== undefined ? data.bulkQuantity : oldData.bulkQuantity;
        data.purchasePrice = calculatePurchasePrice(newBulkPrice, newBulkQuantity);
      }
    }
    // 手动模式下，如果用户提供了purchasePrice则使用，否则保留原值

    await material.update(data);

    // 重新获取更新后的数据
    const updatedMaterial = await Material.findByPk(req.params.id);
    const newData = {
      bulkPurchasePrice: parseFloat(updatedMaterial.bulkPurchasePrice || updatedMaterial.bulk_purchase_price || 0),
      bulkQuantity: parseFloat(updatedMaterial.bulkQuantity || updatedMaterial.bulk_quantity || 0),
      purchasePrice: parseFloat(updatedMaterial.purchasePrice || updatedMaterial.purchase_price || 0),
      bulkUnit: updatedMaterial.bulkUnit || updatedMaterial.bulk_unit || '件'
    };

    // 记录价格变更历史
    await recordPriceHistory(
      req.params.id,
      updatedMaterial.name,
      oldData,
      newData,
      req.body.operator || '系统'
    );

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

        // 4. 同步更新抖音套餐中关联该产品的成本（级联更新）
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
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 删除原料
router.delete('/:id', async (req, res) => {
  try {
    const material = await Material.findByPk(req.params.id);
    if (!material) {
      return res.status(404).json({ code: 404, message: '原料不存在' });
    }
    await material.destroy();
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取原料价格变更历史
router.get('/:id/price-history', async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);

    const { count, rows } = await MaterialPriceHistory.findAndCountAll({
      where: { materialId: req.params.id },
      order: [['timestamp', 'DESC']],
      offset,
      limit
    });

    const historyList = rows.map(record => ({
      id: record.id,
      timestamp: record.timestamp,
      operator: record.operator,
      materialId: record.materialId,
      materialName: record.materialName,
      oldBulkPurchasePrice: parseFloat(record.oldBulkPurchasePrice || record.old_bulk_purchase_price || 0),
      newBulkPurchasePrice: parseFloat(record.newBulkPurchasePrice || record.new_bulk_purchase_price || 0),
      oldBulkQuantity: parseFloat(record.oldBulkQuantity || record.old_bulk_quantity || 0),
      newBulkQuantity: parseFloat(record.newBulkQuantity || record.new_bulk_quantity || 0),
      oldPurchasePrice: parseFloat(record.oldPurchasePrice || record.old_purchase_price || 0),
      newPurchasePrice: parseFloat(record.newPurchasePrice || record.new_purchase_price || 0)
    }));

    res.json({
      code: 200,
      data: {
        list: historyList,
        total: count,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 计算采购单价（用于前端实时计算）
router.post('/calculate-price', async (req, res) => {
  try {
    const { bulkPurchasePrice, bulkQuantity } = req.body;

    const validationErrors = validateMaterial({ bulkPurchasePrice, bulkQuantity, priceCalcMode: 'auto' });
    if (validationErrors.length > 0) {
      return res.status(400).json({ code: 400, message: validationErrors.join('; ') });
    }

    const purchasePrice = calculatePurchasePrice(bulkPurchasePrice, bulkQuantity);

    res.json({
      code: 200,
      data: {
        purchasePrice,
        bulkPurchasePrice: parseFloat(bulkPurchasePrice || 0),
        bulkQuantity: parseFloat(bulkQuantity || 0)
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 切换计算模式
router.post('/:id/toggle-calc-mode', async (req, res) => {
  try {
    const material = await Material.findByPk(req.params.id);
    if (!material) {
      return res.status(404).json({ code: 404, message: '原料不存在' });
    }

    const { mode } = req.body; // 'auto' 或 'manual'
    if (!mode || !['auto', 'manual'].includes(mode)) {
      return res.status(400).json({ code: 400, message: '无效的计算模式，必须是 auto 或 manual' });
    }

    const currentMode = material.priceCalcMode || material.price_calc_mode || 'auto';
    if (currentMode === mode) {
      return res.json({ code: 200, data: formatMaterial(material), message: '已经是该模式' });
    }

    const updateData = { priceCalcMode: mode };

    // 如果切换到自动模式，重新计算采购单价
    if (mode === 'auto') {
      const bulkPrice = parseFloat(material.bulkPurchasePrice || material.bulk_purchase_price || 0);
      const bulkQty = parseFloat(material.bulkQuantity || material.bulk_quantity || 0);
      if (bulkQty > 0) {
        updateData.purchasePrice = calculatePurchasePrice(bulkPrice, bulkQty);
      }
    }

    await material.update(updateData);

    const updatedMaterial = await Material.findByPk(req.params.id);
    res.json({
      code: 200,
      data: formatMaterial(updatedMaterial),
      message: mode === 'auto' ? '已切换为自动计算模式' : '已切换为手动输入模式'
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 批量修改原料分类
router.post('/batch-update-category', async (req, res) => {
  try {
    const { ids, category } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ code: 400, message: '请提供要修改的原料ID列表' });
    }

    if (!category) {
      return res.status(400).json({ code: 400, message: '请提供目标分类' });
    }

    // 验证分类是否有效
    const validCategories = ['meat', 'vegetable', 'seasoning', 'packaging', 'other'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({ code: 400, message: '无效的分类' });
    }

    // 批量更新
    const updatedCount = await Material.update(
      { category, updatedAt: Date.now() },
      { where: { id: ids } }
    );

    res.json({
      code: 200,
      message: 'success',
      data: {
        updated: ids.length,
        ids: ids,
        category: category
      }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
