import { DataTypes } from "sequelize";

export default function defineProcurementOrderDetail(sequelize) {
  return sequelize.define(
    "ProcurementOrderDetail",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  order_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
  },
  material_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  material_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  specification: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  unit: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  purchase_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: false,
  },
  unit_price: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  amount: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_procurement_order_detail",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_procurement_order_detail_order_id", fields: ["order_id"] },
      ],
    }
  );
}
