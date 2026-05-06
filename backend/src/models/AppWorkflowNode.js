import { DataTypes } from "sequelize";

export default function defineAppWorkflowNode(sequelize) {
  return sequelize.define(
    "AppWorkflowNode",
    {
      id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      scope: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
      module_key: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      node_order: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      node_name: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      approver: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      approval_mode: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
      approval_time_limit: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      version: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      is_latest: {
        type: DataTypes.TINYINT,
        allowNull: false,
        defaultValue: 1,
      },
      enabled: {
        type: DataTypes.TINYINT,
        allowNull: false,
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
      },
    },
    {
      tableName: "t_app_workflow_node",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_app_workflow_node_scope_module", fields: ["scope", "module_key"] },
        { name: "idx_app_workflow_node_scope_module_order", fields: ["scope", "module_key", "node_order"] },
      ],
    }
  );
}
