import { DataTypes } from "sequelize";

export default function defineInventoryOpening(sequelize) {
  return sequelize.define(
    "InventoryOpening",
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
  warehouse_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  opening_qty: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: false,
  },
  unit: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  audit_status: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_inventory_opening",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_inventory_opening_material_warehouse", unique: true, fields: ["material_code","warehouse_code"] },
        { name: "idx_inventory_opening_material_code_create_time", fields: ["material_code","create_time"] },
      ],
    }
  );
}
