import { DataTypes } from "sequelize";

export default function defineFirstWarehouseArchive(sequelize) {
  return sequelize.define(
    "FirstWarehouseArchive",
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
  warehouse_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  warehouse_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  warehouse_level: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  monthly_settle_mode: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  inbound_mode: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  manager_user_id: {
    type: DataTypes.BIGINT,
    allowNull: true,
  },
  warehouse_status: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  last_monthly_time: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  seal_start_time: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  seal_end_time: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  receive_confirm_flag: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 0,
  },
  monthly_auth_flag: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 0,
  },
  unfinished_restrict_flag: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 0,
  },
  user_permission_flag: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 0,
  },
  status: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 1,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_first_warehouse_archive",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_first_warehouse_archive_code", unique: true, fields: ["warehouse_code"] },
        { name: "idx_first_warehouse_archive_manager_user_id", fields: ["manager_user_id"] },
        { name: "idx_first_warehouse_archive_status", fields: ["status"] },
        { name: "idx_first_warehouse_archive_code_time", fields: ["warehouse_code","create_time"] },
      ],
    }
  );
}
