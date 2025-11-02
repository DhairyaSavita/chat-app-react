module.exports = (sequelize, DataTypes) => {
  const ConversationUser = sequelize.define('ConversationUser', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    conversationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'conversations',
        key: 'id'
      }
    },
    role: {
      type: DataTypes.ENUM('member', 'admin', 'moderator'),
      defaultValue: 'member'
    },
    joinedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'conversation_users',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['userId', 'conversationId']
      }
    ]
  });

  return ConversationUser;
};