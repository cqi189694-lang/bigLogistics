import { DataTypes } from "sequelize";

export default function defineWarehouseCheckReport(sequelize) {
  return sequelize.define(
    "WarehouseCheckReport",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  check_scope: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  warehouse_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  check_type: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  check_result: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  abnormal_count: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  report_content: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  suggestion: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  create_user: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  create_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
    },
    {
      tableName: "t_warehouse_check_report",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_warehouse_check_report_warehouse_code_create_time", fields: ["warehouse_code","create_time"] },
      ],
    }
  );
}
