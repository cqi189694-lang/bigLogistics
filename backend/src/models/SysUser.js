import { DataTypes } from "sequelize";

export default function defineSysUser(sequelize) {
  return sequelize.define(
    "SysUser",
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
  username: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  password: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  real_name: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  phone: {
    type: DataTypes.STRING(11),
    allowNull: true,
  },
  email: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  avatar_url: {
    type: DataTypes.TEXT("long"),
    allowNull: true,
  },
  org_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
  },
  status: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 1,
  },
    },
    {
      tableName: "t_sys_user",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_sys_user_username", unique: true, fields: ["username"] },
        { name: "idx_sys_user_org_id", fields: ["org_id"] },
        { name: "idx_sys_user_status", fields: ["status"] },
      ],
    }
  );
}
