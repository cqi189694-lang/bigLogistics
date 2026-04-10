import { DataTypes } from "sequelize";

export default function defineFirstWarehouseReturnInboundRel(sequelize) {
  return sequelize.define(
    "FirstWarehouseReturnInboundRel",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  return_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
  },
  inbound_no: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  material_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  inbound_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: true,
  },
  returned_quantity: {
    type: DataTypes.DECIMAL(14, 4),
    allowNull: true,
  },
    },
    {
      tableName: "t_first_warehouse_return_inbound_rel",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_first_warehouse_return_inbound_rel_return_id", fields: ["return_id"] },
        { name: "idx_first_warehouse_return_inbound_rel_inbound_no", fields: ["inbound_no"] },
      ],
    }
  );
}
