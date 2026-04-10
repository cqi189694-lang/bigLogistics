import { DataTypes } from "sequelize";

export default function defineInventoryChangeLog(sequelize) {
  return sequelize.define(
    "InventoryChangeLog",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  material_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  change_type: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  change_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: false,
  },
  change_amount: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  related_order_id: {
    type: DataTypes.BIGINT,
    allowNull: true,
  },
  related_order_type: {
    type: DataTypes.STRING(30),
    allowNull: true,
  },
  operate_user: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  operate_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
    },
    {
      tableName: "t_inventory_change_log",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_inventory_change_log_material_code_operate_time", fields: ["material_code","operate_time"] },
        { name: "idx_inventory_change_log_related_order", fields: ["related_order_type","related_order_id"] },
      ],
    }
  );
}
