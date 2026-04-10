import { DataTypes } from "sequelize";

export default function defineFirstWarehouseReturnMain(sequelize) {
  return sequelize.define(
    "FirstWarehouseReturnMain",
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
  return_no: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  supplier_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  dept_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  warehouse_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  return_person: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  return_date: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  return_status: {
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
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_first_warehouse_return_main",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_first_warehouse_return_main_no", unique: true, fields: ["return_no"] },
        { name: "idx_first_warehouse_return_main_warehouse_code_create_time", fields: ["warehouse_code","create_time"] },
      ],
    }
  );
}
