const { sequelize } = require('../config/database');
const { DataTypes } = require('sequelize');

const DouyinOrder = sequelize.define('DouyinOrder', {
  id: {
    type: DataTypes.STRING(50),
    primaryKey: true
  },
  orderId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '订单ID'
  },
  orderTag: {
    type: DataTypes.STRING(100),
    comment: '订单标签'
  },
  orderStatus: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '订单状态'
  },
  afterSaleFlag: {
    type: DataTypes.STRING(50),
    comment: '售后标识'
  },
  orderTime: {
    type: DataTypes.DATE,
    comment: '下单时间'
  },
  payTime: {
    type: DataTypes.DATE,
    comment: '支付时间'
  },
  productName: {
    type: DataTypes.STRING(200),
    allowNull: false,
    comment: '商品名称'
  },
  productType: {
    type: DataTypes.STRING(50),
    comment: '商品类型'
  },
  productId: {
    type: DataTypes.STRING(50),
    comment: '商品ID'
  },
  quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    comment: '购买数量'
  },
  consumerUid: {
    type: DataTypes.STRING(100),
    comment: '消费者UID'
  },
  currency: {
    type: DataTypes.STRING(20),
    defaultValue: '人民币',
    comment: '商品售价币种'
  },
  unitPrice: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '商品售价（单价）'
  },
  originalPrice: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '用户侧划线价'
  },
  expectedIncome: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '预计收入'
  },
  customerPaid: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '顾客实付金额'
  },
  orderReceived: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '订单实收'
  },
  merchantSubsidy: {
    type: DataTypes.STRING(50),
    comment: '商家补贴'
  },
  subsidyDetail: {
    type: DataTypes.STRING(200),
    comment: '商家补贴优惠明细'
  },
  promoter: {
    type: DataTypes.STRING(100),
    comment: '带货人'
  },
  promoterRole: {
    type: DataTypes.STRING(50),
    comment: '带货角色'
  },
  salesChannel: {
    type: DataTypes.STRING(50),
    comment: '成交渠道'
  },
  couponCode: {
    type: DataTypes.STRING(50),
    comment: '券码'
  },
  verifyStore: {
    type: DataTypes.STRING(200),
    comment: '核销门店'
  },
  verifyStatus: {
    type: DataTypes.STRING(50),
    comment: '状态'
  },
  verifyTime: {
    type: DataTypes.DATE,
    comment: '核销时间'
  },
  afterSaleId: {
    type: DataTypes.STRING(100),
    comment: '售后编号'
  },
  afterSaleReason: {
    type: DataTypes.STRING(200),
    comment: '售后原因'
  },
  refundInitiator: {
    type: DataTypes.STRING(50),
    comment: '退款发起方'
  },
  refundAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    comment: '退款金额'
  },
  refundQuantity: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: '退款券数'
  }
}, {
  tableName: 'douyin_orders',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  underscored: true,
  indexes: [
    { fields: ['order_id'], unique: true },
    { fields: ['product_name'] },
    { fields: ['order_status'] },
    { fields: ['order_time'] },
    { fields: ['sales_channel'] },
    { fields: ['verify_store'] }
  ]
});

module.exports = DouyinOrder;
