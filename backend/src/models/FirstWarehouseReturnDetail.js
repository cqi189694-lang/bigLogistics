import { DataTypes } from "sequelize";

export default function defineFirstWarehouseReturnDetail(sequelize) {
  return sequelize.define(
    "FirstWarehouseReturnDetail",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  return_id: {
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
  return_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: false,
  },
  return_price: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  return_amount: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  stock_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_first_warehouse_return_detail",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_first_warehouse_return_detail_return_id", fields: ["return_id"] },
      ],
    }
  );
}
