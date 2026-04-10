import { DataTypes } from "sequelize";

export default function defineSysUserRole(sequelize) {
  return sequelize.define(
    "SysUserRole",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
  },
  role_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
  },
  create_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
    },
    {
      tableName: "t_sys_user_role",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_sys_user_role", unique: true, fields: ["user_id","role_id"] },
        { name: "idx_sys_user_role_user_id", fields: ["user_id"] },
        { name: "idx_sys_user_role_role_id", fields: ["role_id"] },
      ],
    }
  );
}
