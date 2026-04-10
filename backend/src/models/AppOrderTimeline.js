import { DataTypes } from "sequelize";

export default function defineAppOrderTimeline(sequelize) {
  return sequelize.define(
    "AppOrderTimeline",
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
      order_no: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      action: {
        type: DataTypes.STRING(30),
        allowNull: false,
      },
      label: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      remark: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      actor: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      event_time: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      tableName: "t_app_order_timeline",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_app_order_timeline_scope_module_order", fields: ["scope", "module_key", "order_no"] },
      ],
    }
  );
}
