const express = require('express');
const { Op } = require('sequelize');
const auth = require('../middleware/auth');
const { chatValidation, validate } = require('../middleware/validation');
const { 
  User, 
  Conversation, 
  Message, 
  ConversationUser,
  Reaction 
} = require('../models');

const router = express.Router();

// Get user conversations
router.get('/conversations', auth, async (req, res) => {
  try {
    const conversations = await Conversation.findAll({
      include: [
        {
          model: User,
          as: 'participants',
          through: { attributes: [] },
          attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen', 'status']
        },
        {
          model: Message,
          as: 'messages',
          limit: 1,
          order: [['createdAt', 'DESC']],
          include: [
            {
              model: User,
              as: 'sender',
              attributes: ['id', 'username']
            }
          ]
        }
      ],
      where: {
        '$participants.id$': req.user.id
      },
      order: [['lastMessageAt', 'DESC']]
    });
    
    res.json({
      success: true,
      data: {
        conversations
      }
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch conversations' 
    });
  }
});

// Create one-to-one conversation
router.post('/conversations', auth, validate(chatValidation.createConversation), async (req, res) => {
  try {
    const { participantId } = req.body;
    
    // Check if conversation already exists
    const existingConversation = await Conversation.findOne({
      include: [
        {
          model: User,
          as: 'participants',
          through: { attributes: [] },
          where: {
            id: { [Op.in]: [req.user.id, participantId] }
          }
        }
      ],
      where: {
        isGroup: false
      },
      having: {
        '$participants.id$': { [Op.length]: 2 }
      }
    });

    if (existingConversation) {
      return res.json({
        success: true,
        data: {
          conversation: existingConversation
        }
      });
    }

    // Create new conversation
    const conversation = await Conversation.create({
      isGroup: false
    });

    // Add both users to conversation
    await ConversationUser.bulkCreate([
      { userId: req.user.id, conversationId: conversation.id },
      { userId: participantId, conversationId: conversation.id }
    ]);

    // Fetch conversation with populated data
    const populatedConversation = await Conversation.findByPk(conversation.id, {
      include: [
        {
          model: User,
          as: 'participants',
          through: { attributes: [] },
          attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen']
        }
      ]
    });
    
    res.status(201).json({
      success: true,
      message: 'Conversation created successfully',
      data: {
        conversation: populatedConversation
      }
    });
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to create conversation' 
    });
  }
});

// Create group conversation
router.post('/groups', auth, validate(chatValidation.createGroup), async (req, res) => {
  try {
    const { groupName, participants } = req.body;
    
    const conversation = await Conversation.create({
      isGroup: true,
      groupName,
      groupAdmin: req.user.id
    });

    // Add all participants including the creator
    const conversationUsers = [
      { userId: req.user.id, conversationId: conversation.id, role: 'admin' },
      ...participants.map(participantId => ({
        userId: participantId,
        conversationId: conversation.id,
        role: 'member'
      }))
    ];

    await ConversationUser.bulkCreate(conversationUsers);

    // Fetch created conversation with populated data
    const populatedConversation = await Conversation.findByPk(conversation.id, {
      include: [
        {
          model: User,
          as: 'participants',
          through: { attributes: [] },
          attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen']
        }
      ]
    });
    
    res.status(201).json({
      success: true,
      message: 'Group created successfully',
      data: {
        conversation: populatedConversation
      }
    });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to create group' 
    });
  }
});

// Get messages for a conversation
router.get('/conversations/:conversationId/messages', auth, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    // Check if user is part of the conversation
    const conversationUser = await ConversationUser.findOne({
      where: {
        conversationId,
        userId: req.user.id
      }
    });

    if (!conversationUser) {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied to this conversation' 
      });
    }

    const { count, rows: messages } = await Message.findAndCountAll({
      where: { conversationId },
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'username', 'avatar']
        },
        {
          model: Reaction,
          as: 'reactions',
          include: [
            {
              model: User,
              as: 'user',
              attributes: ['id', 'username']
            }
          ]
        },
        {
          model: Message,
          as: 'replyTo',
          include: [
            {
              model: User,
              as: 'sender',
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
        messages: messages.reverse(), // Return in chronological order
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch messages' 
    });
  }
});

// Send message
router.post('/conversations/:conversationId/messages', auth, validate(chatValidation.sendMessage), async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { content, replyToId } = req.body;

    // Check if user is part of the conversation
    const conversationUser = await ConversationUser.findOne({
      where: {
        conversationId,
        userId: req.user.id
      }
    });

    if (!conversationUser) {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied to this conversation' 
      });
    }

    const message = await Message.create({
      conversationId,
      senderId: req.user.id,
      content,
      replyToId
    });

    // Update conversation's last message timestamp
    await Conversation.update(
      { lastMessageAt: new Date() },
      { where: { id: conversationId } }
    );

    // Populate message with sender and reply data
    const populatedMessage = await Message.findByPk(message.id, {
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'username', 'avatar']
        },
        {
          model: Message,
          as: 'replyTo',
          include: [
            {
              model: User,
              as: 'sender',
              attributes: ['id', 'username']
            }
          ]
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: {
        message: populatedMessage
      }
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to send message' 
    });
  }
});

// Delete message
router.delete('/messages/:messageId', auth, async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findOne({
      where: {
        id: messageId,
        senderId: req.user.id // Users can only delete their own messages
      }
    });

    if (!message) {
      return res.status(404).json({ 
        success: false,
        message: 'Message not found or access denied' 
      });
    }

    await message.update({ isDeleted: true });

    res.json({
      success: true,
      message: 'Message deleted successfully'
    });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to delete message' 
    });
  }
});

module.exports = router;