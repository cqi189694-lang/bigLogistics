import { DataTypes } from "sequelize";

export default function defineMaterialArchive(sequelize) {
  return sequelize.define(
    "MaterialArchive",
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
  material_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  material_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  specification: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  unit: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  package_unit: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  package_description: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  brand: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  category_id: {
    type: DataTypes.BIGINT,
    allowNull: true,
  },
  reference_price: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  manufacturer_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  supplier_code: {
    type: DataTypes.STRING(20),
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
      tableName: "t_material_archive",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_material_archive_code", unique: true, fields: ["material_code"] },
        { name: "idx_material_archive_category_id", fields: ["category_id"] },
        { name: "idx_material_archive_status", fields: ["status"] },
      ],
    }
  );
}
