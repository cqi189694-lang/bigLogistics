import { DataTypes } from "sequelize";

export default function defineSysUserPerm(sequelize) {
  return sequelize.define(
    "SysUserPerm",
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
      tableName: "t_sys_user_perm",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_sys_user_perm", unique: true, fields: ["user_id", "perm_id"] },
        { name: "idx_sys_user_perm_user_id", fields: ["user_id"] },
        { name: "idx_sys_user_perm_perm_id", fields: ["perm_id"] },
      ],
    }
  );
}
