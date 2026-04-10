import { DataTypes } from "sequelize";

export default function defineFirstWarehouseCheckMain(sequelize) {
  return sequelize.define(
    "FirstWarehouseCheckMain",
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
  check_no: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  warehouse_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  check_date: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  checker: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  check_status: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  material_total_count: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  difference_total_amount: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_first_warehouse_check_main",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_first_warehouse_check_main_no", unique: true, fields: ["check_no"] },
        { name: "idx_first_warehouse_check_main_warehouse_code_create_time", fields: ["warehouse_code","create_time"] },
      ],
    }
  );
}
