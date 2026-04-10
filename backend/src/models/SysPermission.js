import { DataTypes } from "sequelize";

export default function defineSysPermission(sequelize) {
  return sequelize.define(
    "SysPermission",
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
  perm_name: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  perm_code: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  perm_type: {
    type: DataTypes.TINYINT,
    allowNull: false,
  },
  parent_id: {
    type: DataTypes.BIGINT,
    allowNull: true,
  },
    },
    {
      tableName: "t_sys_permission",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_sys_permission_code", unique: true, fields: ["perm_code"] },
        { name: "idx_sys_permission_parent_id", fields: ["parent_id"] },
      ],
    }
  );
}
