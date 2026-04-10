import { DataTypes } from "sequelize";

export default function defineSysRole(sequelize) {
  return sequelize.define(
    "SysRole",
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
  role_name: {
    type: DataTypes.STRING(30),
    allowNull: false,
  },
  role_desc: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
    },
    {
      tableName: "t_sys_role",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_sys_role_name", unique: true, fields: ["role_name"] },
      ],
    }
  );
}
