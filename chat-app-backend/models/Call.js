module.exports = (sequelize, DataTypes) => {
  const Call = sequelize.define('Call', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    conversationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'conversations',
        key: 'id'
      }
    },
    initiatorId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    recipientId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    callType: {
      type: DataTypes.ENUM('audio', 'video'),
      defaultValue: 'audio'
    },
    status: {
      type: DataTypes.ENUM('initiated', 'ringing', 'active', 'ended', 'missed', 'rejected'),
      defaultValue: 'initiated'
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    endedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    duration: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    }
  }, {
    tableName: 'calls',
    timestamps: true
  });

  return Call;
};