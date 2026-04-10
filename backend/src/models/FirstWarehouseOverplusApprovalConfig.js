import { DataTypes } from "sequelize";

export default function defineFirstWarehouseOverplusApprovalConfig(sequelize) {
  return sequelize.define(
    "FirstWarehouseOverplusApprovalConfig",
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
  config_name: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  approval_node: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  node_name: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  approver: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  approval_mode: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  approval_time_limit: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  is_default: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 0,
  },
    },
    {
      tableName: "t_first_warehouse_overplus_approval_config",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_first_warehouse_overplus_approval_config_default", fields: ["is_default"] },
      ],
    }
  );
}
