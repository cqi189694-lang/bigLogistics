import { DataTypes } from "sequelize";

export default function defineReportPrintTemplate(sequelize) {
  return sequelize.define(
    "ReportPrintTemplate",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  template_name: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  report_type: {
    type: DataTypes.STRING(30),
    allowNull: false,
  },
  template_content: {
    type: DataTypes.JSON,
    allowNull: false,
  },
  is_default: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 0,
  },
  create_user: {
    type: DataTypes.STRING(20),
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
    defaultValue: 0,
  },
    },
    {
      tableName: "t_report_print_template",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_report_print_template_report_type", fields: ["report_type"] },
      ],
    }
  );
}
