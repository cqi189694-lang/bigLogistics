import { DataTypes } from "sequelize";

export default function defineMaterialCategory(sequelize) {
  return sequelize.define(
    "MaterialCategory",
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
  category_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  category_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  parent_id: {
    type: DataTypes.BIGINT,
    allowNull: true,
  },
  category_level: {
    type: DataTypes.INTEGER,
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
      tableName: "t_material_category",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_material_category_code", unique: true, fields: ["category_code"] },
        { name: "idx_material_category_parent_id", fields: ["parent_id"] },
        { name: "idx_material_category_status", fields: ["status"] },
      ],
    }
  );
}
