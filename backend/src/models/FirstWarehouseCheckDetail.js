import { DataTypes } from "sequelize";

export default function defineFirstWarehouseCheckDetail(sequelize) {
  return sequelize.define(
    "FirstWarehouseCheckDetail",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  check_id: {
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
  book_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: true,
  },
  book_price: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  book_amount: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  actual_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: true,
  },
  actual_price: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  actual_amount: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  diff_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: true,
  },
  diff_amount: {
    type: DataTypes.DECIMAL(14, 2),
    allowNull: true,
  },
  check_result: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
    },
    {
      tableName: "t_first_warehouse_check_detail",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_first_warehouse_check_detail_check_id", fields: ["check_id"] },
      ],
    }
  );
}
