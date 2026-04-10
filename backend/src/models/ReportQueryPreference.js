import { DataTypes } from "sequelize";

export default function defineReportQueryPreference(sequelize) {
  return sequelize.define(
    "ReportQueryPreference",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
  },
  report_type: {
    type: DataTypes.STRING(30),
    allowNull: false,
  },
  query_filters: {
    type: DataTypes.JSON,
    allowNull: true,
  },
  update_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
    },
    {
      tableName: "t_report_query_preference",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_report_preference", unique: true, fields: ["user_id","report_type"] },
        { name: "idx_report_query_preference_user_id", fields: ["user_id"] },
      ],
    }
  );
}
