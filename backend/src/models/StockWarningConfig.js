import { DataTypes } from "sequelize";

export default function defineStockWarningConfig(sequelize) {
  return sequelize.define(
    "StockWarningConfig",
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
  min_stock: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: true,
  },
  max_stock: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: true,
  },
  warning_mode: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  notify_mode: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  is_valid: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 1,
  },
    },
    {
      tableName: "t_stock_warning_config",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_stock_warning_config_material_warehouse", unique: true, fields: ["material_code","warehouse_code"] },
        { name: "idx_stock_warning_config_valid", fields: ["is_valid"] },
      ],
    }
  );
}
