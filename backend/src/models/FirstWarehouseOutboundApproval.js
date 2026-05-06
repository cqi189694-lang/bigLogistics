import { DataTypes } from "sequelize";

export default function defineFirstWarehouseOutboundApproval(sequelize) {
  return sequelize.define(
    "FirstWarehouseOutboundApproval",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  outbound_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
  },
  approval_node: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  approver: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  node_order: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  node_name: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  approval_mode: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  approval_time_limit: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  timeout_reminded: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 0,
  },
  timeout_remind_time: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  approval_result: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  reject_reason: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  approval_time: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  create_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
    },
    {
      tableName: "t_first_warehouse_outbound_approval",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_first_warehouse_outbound_approval_outbound_id", fields: ["outbound_id"] },
      ],
    }
  );
}
