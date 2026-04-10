import { DataTypes } from "sequelize";

export default function defineDepartmentMaterialApplyDetail(sequelize) {
  return sequelize.define(
    "DepartmentMaterialApplyDetail",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  apply_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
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
  apply_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: false,
  },
  unit_price: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  amount: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_department_material_apply_detail",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_department_material_apply_detail_apply_id", fields: ["apply_id"] },
      ],
    }
  );
}
