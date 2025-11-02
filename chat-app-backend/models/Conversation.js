module.exports = (sequelize, DataTypes) => {
  const Conversation = sequelize.define('Conversation', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    isGroup: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    groupName: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        len: [1, 100]
      }
    },
    groupDescription: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    groupAvatar: {
      type: DataTypes.STRING,
      allowNull: true
    },
    groupAdmin: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    lastMessageAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  }, {
    tableName: 'conversations',
    timestamps: true,
    indexes: [
      {
        fields: ['lastMessageAt']
      },
      {
        fields: ['isGroup']
      }
    ]
  });

  return Conversation;
};