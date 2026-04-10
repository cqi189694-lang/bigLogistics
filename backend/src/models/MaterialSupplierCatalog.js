import { DataTypes } from "sequelize";

export default function defineMaterialSupplierCatalog(sequelize) {
  return sequelize.define(
    "MaterialSupplierCatalog",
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
  supplier_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  supply_mode: {
    type: DataTypes.STRING(30),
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
      tableName: "t_material_supplier_catalog",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_material_supplier_catalog", unique: true, fields: ["material_code","supplier_code"] },
        { name: "idx_material_supplier_catalog_status", fields: ["status"] },
      ],
    }
  );
}
