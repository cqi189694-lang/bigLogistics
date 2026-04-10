import { DataTypes } from "sequelize";

export default function defineFirstWarehouseOutbound(sequelize) {
  return sequelize.define(
    "FirstWarehouseOutbound",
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
  outbound_no: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  outbound_mode: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  outbound_type: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  use_dept: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  use_user: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  warehouse_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  outbound_time: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  outbound_status: {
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
  related_apply_no: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  related_inbound_no: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_first_warehouse_outbound",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_first_warehouse_outbound_no", unique: true, fields: ["outbound_no"] },
        { name: "idx_first_warehouse_outbound_status_create_time", fields: ["outbound_status","create_time"] },
        { name: "idx_first_warehouse_outbound_warehouse_code_create_time", fields: ["warehouse_code","create_time"] },
      ],
    }
  );
}
