import { DataTypes } from "sequelize";

export default function defineFirstWarehouseInbound(sequelize) {
  return sequelize.define(
    "FirstWarehouseInbound",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  create_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  update_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  delete_flag: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 0,
  },
  inbound_no: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  inbound_mode: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  purchase_dept: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  storekeeper: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  purchaser: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  supplier_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  warehouse_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  receiver: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  delivery_no: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  inbound_time: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  inbound_status: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  total_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: true,
  },
  total_amount: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  related_purchase_no: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_first_warehouse_inbound",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_first_warehouse_inbound_no", unique: true, fields: ["inbound_no"] },
        { name: "idx_first_warehouse_inbound_status_create_time", fields: ["inbound_status","create_time"] },
        { name: "idx_first_warehouse_inbound_warehouse_code_create_time", fields: ["warehouse_code","create_time"] },
      ],
    }
  );
}
