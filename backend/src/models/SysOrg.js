import { DataTypes } from "sequelize";

export default function defineSysOrg(sequelize) {
  return sequelize.define(
    "SysOrg",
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
  org_code: {
    type: DataTypes.STRING(10),
    allowNull: false,
  },
  org_name: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  parent_id: {
    type: DataTypes.BIGINT,
    allowNull: true,
  },
  leader_id: {
    type: DataTypes.BIGINT,
    allowNull: true,
  },
  contact: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
    },
    {
      tableName: "t_sys_org",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_sys_org_code", unique: true, fields: ["org_code"] },
        { name: "uk_sys_org_name", unique: true, fields: ["org_name"] },
        { name: "idx_sys_org_parent_id", fields: ["parent_id"] },
        { name: "idx_sys_org_leader_id", fields: ["leader_id"] },
      ],
    }
  );
}
