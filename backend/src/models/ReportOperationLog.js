import { DataTypes } from "sequelize";

export default function defineReportOperationLog(sequelize) {
  return sequelize.define(
    "ReportOperationLog",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  operate_user: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  operate_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  operate_type: {
    type: DataTypes.STRING(30),
    allowNull: false,
  },
  operate_content: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  ip_address: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_report_operation_log",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_report_operation_log_operate_time", fields: ["operate_time"] },
      ],
    }
  );
}
