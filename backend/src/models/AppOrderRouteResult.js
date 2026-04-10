import { DataTypes } from "sequelize";

export default function defineAppOrderRouteResult(sequelize) {
  return sequelize.define(
    "AppOrderRouteResult",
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
      source_order_no: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      target_type: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      target_order_no: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      target_status: {
        type: DataTypes.STRING(30),
        allowNull: true,
      },
      create_time: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      tableName: "t_app_order_route_result",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_app_order_route_result_scope_module_source", fields: ["scope", "module_key", "source_order_no"] },
      ],
    }
  );
}
