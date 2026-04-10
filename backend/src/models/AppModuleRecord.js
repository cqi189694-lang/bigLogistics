import { DataTypes } from "sequelize";

export default function defineAppModuleRecord(sequelize) {
  return sequelize.define(
    "AppModuleRecord",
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
      record_code: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      record_name: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      biz_status: {
        type: DataTypes.STRING(30),
        allowNull: true,
      },
      record_data: {
        type: DataTypes.JSON,
        allowNull: true,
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
      tableName: "t_app_module_record",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_app_module_record_scope_module", fields: ["scope", "module_key"] },
        { name: "idx_app_module_record_scope_module_code", fields: ["scope", "module_key", "record_code"] },
      ],
    }
  );
}
