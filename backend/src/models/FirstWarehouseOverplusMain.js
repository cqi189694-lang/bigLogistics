import { DataTypes } from "sequelize";

export default function defineFirstWarehouseOverplusMain(sequelize) {
  return sequelize.define(
    "FirstWarehouseOverplusMain",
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
  overflow_no: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  warehouse_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  overflow_date: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  overflow_person: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  overflow_reason: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  overflow_status: {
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
      tableName: "t_first_warehouse_overplus_main",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_first_warehouse_overplus_main_no", unique: true, fields: ["overflow_no"] },
        { name: "idx_first_warehouse_overplus_main_warehouse_code_create_time", fields: ["warehouse_code","create_time"] },
      ],
    }
  );
}
