-- 为 materials 表添加新字段

-- 添加整件采购价字段
ALTER TABLE materials
ADD COLUMN IF NOT EXISTS bulk_purchase_price DECIMAL(10,2) NOT NULL DEFAULT 0
COMMENT '整件采购价（元）';

-- 添加整件数量字段
ALTER TABLE materials
ADD COLUMN IF NOT EXISTS bulk_quantity DECIMAL(10,2) NOT NULL DEFAULT 0
COMMENT '整件数量';

-- 添加整件单位字段
ALTER TABLE materials
ADD COLUMN IF NOT EXISTS bulk_unit VARCHAR(20) DEFAULT '件'
COMMENT '整件单位（如：箱、袋、桶、件等）';

-- 添加计算模式字段
ALTER TABLE materials
ADD COLUMN IF NOT EXISTS price_calc_mode VARCHAR(10) DEFAULT 'auto'
COMMENT '计算模式：auto自动计算 / manual手动输入';

-- 查看表结构
DESCRIBE materials;
