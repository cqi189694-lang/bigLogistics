import { DataTypes } from "sequelize";

export default function defineSysRolePerm(sequelize) {
  return sequelize.define(
    "SysRolePerm",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  role_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
  },
  perm_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
  },
  create_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
    },
    {
      tableName: "t_sys_role_perm",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_sys_role_perm", unique: true, fields: ["role_id","perm_id"] },
        { name: "idx_sys_role_perm_role_id", fields: ["role_id"] },
        { name: "idx_sys_role_perm_perm_id", fields: ["perm_id"] },
      ],
    }
  );
}
