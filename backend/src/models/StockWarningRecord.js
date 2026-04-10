import { DataTypes } from "sequelize";

export default function defineStockWarningRecord(sequelize) {
  return sequelize.define(
    "StockWarningRecord",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  config_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
  },
  material_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  warehouse_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  warning_type: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  current_stock_qty: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: false,
  },
  warning_time: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  warning_status: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  handle_user: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  handle_time: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  handle_remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_stock_warning_record",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_stock_warning_record_config_id", fields: ["config_id"] },
        { name: "idx_stock_warning_record_warning_time", fields: ["warning_time"] },
      ],
    }
  );
}
