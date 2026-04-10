import { DataTypes } from "sequelize";

export default function defineWarehouseMonthlyRecord(sequelize) {
  return sequelize.define(
    "WarehouseMonthlyRecord",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  warehouse_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  monthly_year: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  monthly_month: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  monthly_type: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  operate_user: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  monthly_status: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  report_url: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  operate_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
    },
    {
      tableName: "t_warehouse_monthly_record",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_warehouse_monthly_record_warehouse_code_operate_time", fields: ["warehouse_code","operate_time"] },
      ],
    }
  );
}
