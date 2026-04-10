import { DataTypes } from "sequelize";

export default function defineAppModuleTemplate(sequelize) {
  return sequelize.define(
    "AppModuleTemplate",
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
      template_name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      template_type: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      template_content: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      is_default: {
        type: DataTypes.TINYINT,
        allowNull: false,
      },
      create_user: {
        type: DataTypes.STRING(50),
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
      tableName: "t_app_module_template",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_app_module_template_scope_module", fields: ["scope", "module_key"] },
      ],
    }
  );
}
