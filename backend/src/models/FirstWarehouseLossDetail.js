import { DataTypes } from "sequelize";

export default function defineFirstWarehouseLossDetail(sequelize) {
  return sequelize.define(
    "FirstWarehouseLossDetail",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  loss_id: {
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
  loss_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: false,
  },
  loss_price: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  loss_amount: {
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
      tableName: "t_first_warehouse_loss_detail",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_first_warehouse_loss_detail_loss_id", fields: ["loss_id"] },
      ],
    }
  );
}
