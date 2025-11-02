const express = require('express');
const auth = require('../middleware/auth');
const { Reaction, Message, ConversationUser } = require('../models');

const router = express.Router();

// Add reaction to message
router.post('/messages/:messageId/reactions', auth, async (req, res) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;

    // Check if message exists and user has access
    const message = await Message.findOne({
      include: [
        {
          model: Message.sequelize.models.Conversation,
          as: 'conversation',
          include: [
            {
              model: Message.sequelize.models.User,
              as: 'participants',
              through: { attributes: [] },
              where: { id: req.user.id }
            }
          ]
        }
      ]
    });

    if (!message) {
      return res.status(404).json({ 
        success: false,
        message: 'Message not found or access denied' 
      });
    }

    // Remove existing reaction from same user with same emoji
    await Reaction.destroy({
      where: {
        messageId,
        userId: req.user.id,
        emoji
      }
    });

    // Add new reaction
    const reaction = await Reaction.create({
      messageId,
      userId: req.user.id,
      emoji
    });

    const populatedReaction = await Reaction.findByPk(reaction.id, {
      include: [
        {
          model: Reaction.sequelize.models.User,
          as: 'user',
          attributes: ['id', 'username', 'avatar']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Reaction added successfully',
      data: {
        reaction: populatedReaction
      }
    });
  } catch (error) {
    console.error('Add reaction error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to add reaction' 
    });
  }
});

// Remove reaction
router.delete('/messages/:messageId/reactions/:emoji', auth, async (req, res) => {
  try {
    const { messageId, emoji } = req.params;

    const deleted = await Reaction.destroy({
      where: {
        messageId,
        userId: req.user.id,
        emoji
      }
    });

    if (!deleted) {
      return res.status(404).json({ 
        success: false,
        message: 'Reaction not found' 
      });
    }

    res.json({
      success: true,
      message: 'Reaction removed successfully'
    });
  } catch (error) {
    console.error('Remove reaction error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to remove reaction' 
    });
  }
});

// Get reactions for a message
router.get('/messages/:messageId/reactions', auth, async (req, res) => {
  try {
    const { messageId } = req.params;

    const reactions = await Reaction.findAll({
      where: { messageId },
      include: [
        {
          model: Reaction.sequelize.models.User,
          as: 'user',
          attributes: ['id', 'username', 'avatar']
        }
      ]
    });

    res.json({
      success: true,
      data: {
        reactions
      }
    });
  } catch (error) {
    console.error('Get reactions error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch reactions' 
    });
  }
});

module.exports = router;