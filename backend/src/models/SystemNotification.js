import { DataTypes } from "sequelize";

export default function defineSystemNotification(sequelize) {
  return sequelize.define(
    "SystemNotification",
    {
      id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },
      recipient_user_id: {
        type: DataTypes.BIGINT,
        allowNull: true,
      },
      recipient_code: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      notify_channel: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "system",
      },
      notify_title: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      notify_content: {
        type: DataTypes.STRING(500),
        allowNull: false,
      },
      target_type: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      target_id: {
        type: DataTypes.BIGINT,
        allowNull: true,
      },
      notify_status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "unread",
      },
      delivery_status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "delivered",
      },
      create_time: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      read_time: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      delete_flag: {
        type: DataTypes.TINYINT,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      tableName: "t_system_notification",
      freezeTableName: true,
      timestamps: false,
      indexes: [
        { name: "idx_system_notification_recipient_status", fields: ["recipient_user_id", "notify_status"] },
        { name: "idx_system_notification_target", fields: ["target_type", "target_id"] },
      ],
    }
  );
}
