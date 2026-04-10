import { DataTypes } from "sequelize";

export default function defineAccountingPeriod(sequelize) {
  return sequelize.define(
    "AccountingPeriod",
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
  period_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  start_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  end_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  period_type: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  status: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 1,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_accounting_period",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_accounting_period_code", unique: true, fields: ["period_code"] },
        { name: "idx_accounting_period_status", fields: ["status"] },
      ],
    }
  );
}
