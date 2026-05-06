import { DataTypes } from "sequelize";

export default function defineDocumentNumberRule(sequelize) {
  return sequelize.define(
    "DocumentNumberRule",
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
  bill_type: {
    type: DataTypes.STRING(30),
    allowNull: false,
  },
  rule_name: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  prefix: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  suffix: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  serial_length: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 6,
  },
  start_serial_no: {
    type: DataTypes.BIGINT,
    allowNull: false,
    defaultValue: 1,
  },
  current_serial_no: {
    type: DataTypes.BIGINT,
    allowNull: false,
    defaultValue: 1,
  },
  status: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 1,
  },
    },
    {
      tableName: "t_document_number_rule",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_document_number_rule_bill_type", unique: true, fields: ["bill_type"] },
        { name: "idx_document_number_rule_status", fields: ["status"] },
      ],
    }
  );
}
