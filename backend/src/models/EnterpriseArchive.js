import { DataTypes } from "sequelize";

export default function defineEnterpriseArchive(sequelize) {
  return sequelize.define(
    "EnterpriseArchive",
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
  enterprise_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  enterprise_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  enterprise_type: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  org_code: {
    type: DataTypes.STRING(18),
    allowNull: true,
  },
  legal_person: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  tax_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  contact_person: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  contact_phone: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  contact_address: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  address: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  bank_info: {
    type: DataTypes.STRING(80),
    allowNull: true,
  },
  supply_scope: {
    type: DataTypes.TEXT,
    allowNull: true,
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
      tableName: "t_enterprise_archive",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_enterprise_archive_code", unique: true, fields: ["enterprise_code"] },
        { name: "idx_enterprise_archive_type", fields: ["enterprise_type"] },
        { name: "idx_enterprise_archive_status", fields: ["status"] },
      ],
    }
  );
}
