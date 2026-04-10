import { DataTypes } from "sequelize";

export default function defineProcurementApproval(sequelize) {
  return sequelize.define(
    "ProcurementApproval",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  order_id: {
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
      tableName: "t_procurement_approval",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_procurement_approval_order_id", fields: ["order_id"] },
      ],
    }
  );
}
