import { DataTypes } from "sequelize";

export default function defineFirstWarehouseOutboundDetail(sequelize) {
  return sequelize.define(
    "FirstWarehouseOutboundDetail",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  outbound_id: {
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
  outbound_quantity: {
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
      tableName: "t_first_warehouse_outbound_detail",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_first_warehouse_outbound_detail_outbound_id", fields: ["outbound_id"] },
      ],
    }
  );
}
