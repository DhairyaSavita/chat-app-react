module.exports = (sequelize, DataTypes) => {
  const Reaction = sequelize.define('Reaction', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    messageId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'messages',
        key: 'id'
      }
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    emoji: {
      type: DataTypes.STRING(10),
      allowNull: false
    }
  }, {
    tableName: 'reactions',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['messageId', 'userId', 'emoji']
      }
    ]
  });

  return Reaction;
};