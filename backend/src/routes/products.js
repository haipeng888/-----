const express = require('express');
const router = express.Router();
const { Product, ProductMaterial, Material } = require('../models');
const { Op, sequelize } = require('sequelize');

// 获取所有产品（包含配方明细）
router.get('/', async (req, res) => {
  try {
    const { category, keyword, isActive } = req.query;
    const where = {};
    
    if (category) where.category = category;
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (keyword) {
      where.name = { [Op.like]: `%${keyword}%` };
    }
    
    const products = await Product.findAll({
      where,
      include: [{
        model: ProductMaterial,
        as: 'materials',
        include: [{
          model: Material,
          attributes: ['id', 'name', 'purchasePrice']
        }]
      }],
      order: [['createdAt', 'DESC']]
    });
    
    // 格式化响应数据
    const formattedProducts = products.map(p => ({
      id: p.id,
      name: p.name,
      category: p.category,
      unitCost: parseFloat(p.unitCost),
      isActive: p.isActive,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      materials: p.materials.map(m => ({
        materialId: m.materialId,
        materialName: m.materialName,
        netQuantity: parseFloat(m.netQuantity),
        grossQuantity: parseFloat(m.grossQuantity),
        isCostReference: m.isCostReference,
        material: m.Material ? {
          id: m.Material.id,
          name: m.Material.name,
          purchasePrice: parseFloat(m.Material.purchasePrice)
        } : null
      }))
    }));
    
    res.json({ code: 200, message: 'success', data: formattedProducts });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取单个产品
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{
        model: ProductMaterial,
        as: 'materials',
        include: [{
          model: Material,
          attributes: ['id', 'name', 'purchasePrice', 'unit']
        }]
      }]
    });
    
    if (!product) {
      return res.status(404).json({ code: 404, message: '产品不存在' });
    }
    
    const formattedProduct = {
      id: product.id,
      name: product.name,
      category: product.category,
      unitCost: parseFloat(product.unitCost),
      isActive: product.isActive,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      materials: product.materials.map(m => ({
        materialId: m.materialId,
        materialName: m.materialName,
        netQuantity: parseFloat(m.netQuantity),
        grossQuantity: parseFloat(m.grossQuantity),
        isCostReference: m.isCostReference,
        material: m.Material ? {
          id: m.Material.id,
          name: m.Material.name,
          purchasePrice: parseFloat(m.Material.purchasePrice),
          unit: m.Material.unit
        } : null
      }))
    };
    
    res.json({ code: 200, message: 'success', data: formattedProduct });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 创建产品
router.post('/', async (req, res) => {
  try {
    const { id, name, category, materials, isActive } = req.body;
    
    // 计算单位成本
    let unitCost = 0;
    if (materials && materials.length > 0) {
      for (const m of materials) {
        const material = await Material.findByPk(m.materialId);
        if (material && m.isCostReference) {
          unitCost += parseFloat(material.purchasePrice) * parseFloat(m.netQuantity);
        }
      }
    }
    
    // 创建产品
    const product = await Product.create({
      id,
      name,
      category,
      unitCost,
      isActive: isActive !== undefined ? isActive : true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    
    // 创建配方明细
    if (materials && materials.length > 0) {
      await ProductMaterial.bulkCreate(
        materials.map(m => ({
          productId: id,
          materialId: m.materialId,
          materialName: m.materialName,
          netQuantity: m.netQuantity,
          grossQuantity: m.grossQuantity,
          isCostReference: m.isCostReference
        }))
      );
    }
    
    res.json({ code: 200, message: 'success', data: product });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 更新产品
router.put('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ code: 404, message: '产品不存在' });
    }
    
    const { name, category, materials, isActive } = req.body;
    
    // 重新计算单位成本
    let unitCost = parseFloat(product.unitCost);
    if (materials && materials.length > 0) {
      unitCost = 0;
      for (const m of materials) {
        const material = await Material.findByPk(m.materialId);
        if (material && m.isCostReference) {
          unitCost += parseFloat(material.purchasePrice) * parseFloat(m.netQuantity);
        }
      }
      
      // 删除旧配方，创建新配方
      await ProductMaterial.destroy({ where: { productId: req.params.id } });
      await ProductMaterial.bulkCreate(
        materials.map(m => ({
          productId: req.params.id,
          materialId: m.materialId,
          materialName: m.materialName,
          netQuantity: m.netQuantity,
          grossQuantity: m.grossQuantity,
          isCostReference: m.isCostReference
        }))
      );
    }
    
    await product.update({
      name: name || product.name,
      category: category || product.category,
      unitCost,
      isActive: isActive !== undefined ? isActive : product.isActive,
      updatedAt: Date.now()
    });

    // 同步更新抖音套餐中关联该产品的成本
    let updatedDouyinPackages = 0;
    const now = Date.now();
    const [douyinPackages] = await sequelize.query(
      'SELECT id, linked_products FROM douyin_packages WHERE linked_products LIKE ?',
      { replacements: [`%"productId":"${req.params.id}"%`] }
    );

    for (const pkg of douyinPackages) {
      let linkedProducts = JSON.parse(pkg.linked_products || '[]');
      let updated = false;

      linkedProducts = linkedProducts.map(lp => {
        if (lp.productId === req.params.id) {
          updated = true;
          return { ...lp, unitCost: unitCost };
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

    res.json({
      code: 200,
      message: updatedDouyinPackages > 0
        ? `success，已同步更新${updatedDouyinPackages}个抖音套餐`
        : 'success',
      data: { product, updatedDouyinPackages }
    });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 删除产品
router.delete('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ code: 404, message: '产品不存在' });
    }
    
    // 删除配方明细
    await ProductMaterial.destroy({ where: { productId: req.params.id } });
    
    // 删除产品
    await product.destroy();
    
    res.json({ code: 200, message: 'success', data: null });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 复制产品
router.post('/:id/copy', async (req, res) => {
  try {
    const { newName } = req.body;
    const sourceProduct = await Product.findByPk(req.params.id, {
      include: [{
        model: ProductMaterial,
        as: 'materials'
      }]
    });
    
    if (!sourceProduct) {
      return res.status(404).json({ code: 404, message: '源产品不存在' });
    }
    
    // 生成新ID
    const newId = `COPY_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // 创建新产品
    const newProduct = await Product.create({
      id: newId,
      name: newName || `${sourceProduct.name}_副本`,
      category: sourceProduct.category,
      unitCost: sourceProduct.unitCost,
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    
    // 复制配方明细
    if (sourceProduct.materials && sourceProduct.materials.length > 0) {
      await ProductMaterial.bulkCreate(
        sourceProduct.materials.map(m => ({
          productId: newId,
          materialId: m.materialId,
          materialName: m.materialName,
          netQuantity: m.netQuantity,
          grossQuantity: m.grossQuantity,
          isCostReference: m.isCostReference
        }))
      );
    }
    
    res.json({ code: 200, message: 'success', data: newProduct });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
