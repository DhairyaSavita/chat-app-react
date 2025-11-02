const express = require('express');
const { Op } = require('sequelize');
const auth = require('../middleware/auth');
const { Message, Conversation, ConversationUser } = require('../models');

const router = express.Router();

// Search messages
router.get('/messages', auth, async (req, res) => {
  try {
    const { q, conversationId, page = 1, limit = 20 } = req.query;
    
    if (!q || q.trim().length === 0) {
      return res.status(400).json({ 
        success: false,
        message: 'Search query is required' 
      });
    }

    const searchQuery = q.trim();
    const offset = (page - 1) * limit;

    // Build where clause
    const whereClause = {
      content: {
        [Op.iLike]: `%${searchQuery}%`
      },
      isDeleted: false
    };

    // If conversationId is provided, search only in that conversation
    if (conversationId) {
      whereClause.conversationId = conversationId;
    } else {
      // Otherwise, search only in user's conversations
      const userConversations = await ConversationUser.findAll({
        where: { userId: req.user.id },
        attributes: ['conversationId']
      });

      const conversationIds = userConversations.map(c => c.conversationId);
      whereClause.conversationId = {
        [Op.in]: conversationIds
      };
    }

    const { count, rows: messages } = await Message.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Message.sequelize.models.User,
          as: 'sender',
          attributes: ['id', 'username', 'avatar']
        },
        {
          model: Message.sequelize.models.Conversation,
          as: 'conversation',
          attributes: ['id', 'isGroup', 'groupName'],
          include: [
            {
              model: Message.sequelize.models.User,
              as: 'participants',
              through: { attributes: [] },
              attributes: ['id', 'username']
            }
          ]
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      success: true,
      data: {
        messages,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit)
        }
      }
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Search failed' 
    });
  }
});

// Search conversations and users
router.get('/conversations', auth, async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({ 
        success: false,
        message: 'Search query is required' 
      });
    }

    const searchQuery = q.trim();

    // Search conversations (groups)
    const groupConversations = await Conversation.findAll({
      include: [
        {
          model: Conversation.sequelize.models.User,
          as: 'participants',
          through: { 
            where: { userId: req.user.id }
          },
          attributes: []
        }
      ],
      where: {
        isGroup: true,
        groupName: {
          [Op.iLike]: `%${searchQuery}%`
        }
      }
    });

    // Search users for one-to-one conversations
    const users = await Conversation.sequelize.models.User.findAll({
      where: {
        id: {
          [Op.ne]: req.user.id
        },
        [Op.or]: [
          { username: { [Op.iLike]: `%${searchQuery}%` } },
          { email: { [Op.iLike]: `%${searchQuery}%` } }
        ]
      },
      attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'status']
    });

    res.json({
      success: true,
      data: {
        conversations: groupConversations,
        users
      }
    });
  } catch (error) {
    console.error('Conversation search error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Search failed' 
    });
  }
});

module.exports = router;