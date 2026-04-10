import { DataTypes } from "sequelize";

export default function defineBaseDictionary(sequelize) {
  return sequelize.define(
    "BaseDictionary",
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
  dict_code: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  dict_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  dict_type: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  dict_source: {
    type: DataTypes.STRING(50),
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
      tableName: "t_base_dictionary",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "uk_base_dictionary_code", unique: true, fields: ["dict_code"] },
        { name: "idx_base_dictionary_type", fields: ["dict_type"] },
        { name: "idx_base_dictionary_status", fields: ["status"] },
      ],
    }
  );
}
