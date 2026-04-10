import { DataTypes } from "sequelize";

export default function defineFirstWarehouseOverplusPrintTemplate(sequelize) {
  return sequelize.define(
    "FirstWarehouseOverplusPrintTemplate",
    {
  id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true,
  },
  template_name: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  template_type: {
    type: DataTypes.STRING(30),
    allowNull: false,
  },
  template_content: {
    type: DataTypes.JSON,
    allowNull: false,
  },
  is_default: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 0,
  },
  create_user: {
    type: DataTypes.STRING(20),
    allowNull: true,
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
    },
    {
      tableName: "t_first_warehouse_overplus_print_template",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_first_warehouse_overplus_print_template_type", fields: ["template_type"] },
      ],
    }
  );
}
