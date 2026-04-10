import { DataTypes } from "sequelize";

export default function defineDepartmentMaterialApply(sequelize) {
  return sequelize.define(
    "DepartmentMaterialApply",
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
  apply_no: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  apply_mode: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  apply_type: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  dept_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  parent_warehouse_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  apply_user: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  apply_time: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  apply_status: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  total_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: true,
  },
  related_history_no: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_department_material_apply",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_department_material_apply_no", unique: true, fields: ["apply_no"] },
        { name: "idx_department_material_apply_status_create_time", fields: ["apply_status","create_time"] },
      ],
    }
  );
}
