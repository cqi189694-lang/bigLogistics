import { DataTypes } from "sequelize";

export default function defineProcurementOrder(sequelize) {
  return sequelize.define(
    "ProcurementOrder",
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
  order_no: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  purchase_mode: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  purchase_dept: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  purchase_user: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  supplier_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  contact_info: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  arrival_deadline: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  total_amount: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  order_status: {
    type: DataTypes.STRING(15),
    allowNull: true,
  },
  related_apply_no: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
    },
    {
      tableName: "t_procurement_order",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_procurement_order_order_no", unique: true, fields: ["order_no"] },
        { name: "idx_procurement_order_status_create_time", fields: ["order_status","create_time"] },
      ],
    }
  );
}
