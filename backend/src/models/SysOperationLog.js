import { DataTypes } from "sequelize";

export default function defineSysOperationLog(sequelize) {
  return sequelize.define(
    "SysOperationLog",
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
  operate_type: {
    type: DataTypes.STRING(30),
    allowNull: false,
  },
  target_type: {
    type: DataTypes.STRING(30),
    allowNull: true,
  },
  target_id: {
    type: DataTypes.BIGINT,
    allowNull: true,
  },
  operate_content: {
    type: DataTypes.STRING(500),
    allowNull: false,
  },
  ip_address: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  operate_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
    },
    {
      tableName: "t_sys_operation_log",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_sys_operation_log_operate_time", fields: ["operate_time"] },
        { name: "idx_sys_operation_log_target", fields: ["target_type","target_id"] },
      ],
    }
  );
}
