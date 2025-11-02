const express = require('express');
const { v4: uuidv4 } = require('uuid');
const auth = require('../middleware/auth');
const webrtcService = require('../services/webrtcService');
const { Call, Conversation, ConversationUser } = require('../models');

const router = express.Router();

// Initiate a call
router.post('/initiate', auth, async (req, res) => {
  try {
    const { conversationId, callType = 'audio' } = req.body;

    // Verify user is in conversation
    const conversation = await Conversation.findByPk(conversationId, {
      include: [
        {
          model: Conversation.sequelize.models.User,
          as: 'participants',
          through: { attributes: [] },
          attributes: ['id']
        }
      ]
    });

    if (!conversation) {
      return res.status(404).json({ 
        success: false,
        message: 'Conversation not found' 
      });
    }

    const participantIds = conversation.participants.map(p => p.id);
    if (!participantIds.includes(req.user.id)) {
      return res.status(403).json({ 
        success: false,
        message: 'Not a participant in this conversation' 
      });
    }

    // For one-to-one calls, find recipient
    let recipientId = null;
    if (!conversation.isGroup) {
      recipientId = participantIds.find(id => id !== req.user.id);
      if (!recipientId) {
        return res.status(400).json({ 
          success: false,
          message: 'Invalid conversation for calling' 
        });
      }
    }

    // Check if user already in a call
    const existingCall = webrtcService.getUserCall(req.user.id);
    if (existingCall) {
      return res.status(400).json({ 
        success: false,
        message: 'You are already in a call',
        data: {
          callId: existingCall.callId
        }
      });
    }

    const callData = webrtcService.createCall(
      req.user.id, 
      recipientId, 
      callType === 'video',
      conversationId
    );

    // Create call record in database
    const callRecord = await Call.create({
      id: callData.callId,
      conversationId,
      initiatorId: req.user.id,
      recipientId,
      callType,
      status: 'initiated'
    });

    res.json({
      success: true,
      message: 'Call initiated successfully',
      data: {
        call: callData,
        callRecord
      }
    });
  } catch (error) {
    console.error('Initiate call error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Call initiation failed' 
    });
  }
});

// Join a call
router.post('/:callId/join', auth, async (req, res) => {
  try {
    const { callId } = req.params;

    const callData = webrtcService.joinCall(callId, req.user.id);
    
    if (!callData) {
      return res.status(404).json({ 
        success: false,
        message: 'Call not found' 
      });
    }

    // Update call record
    await Call.update(
      { 
        status: 'active',
        startedAt: new Date()
      },
      { where: { id: callId } }
    );

    res.json({
      success: true,
      message: 'Joined call successfully',
      data: {
        call: callData
      }
    });
  } catch (error) {
    console.error('Join call error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to join call' 
    });
  }
});

// Leave a call
router.post('/:callId/leave', auth, async (req, res) => {
  try {
    const { callId } = req.params;

    const callData = webrtcService.leaveCall(callId, req.user.id);
    
    if (callData && callData.participants.length === 0) {
      // Last participant left, end the call
      await Call.update(
        { 
          status: 'ended',
          endedAt: new Date(),
          duration: Math.floor((new Date() - new Date(callData.createdAt)) / 1000)
        },
        { where: { id: callId } }
      );
    }

    res.json({
      success: true,
      message: 'Left call successfully',
      data: {
        callData 
      }
    });
  } catch (error) {
    console.error('Leave call error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to leave call' 
    });
  }
});

// End a call
router.post('/:callId/end', auth, async (req, res) => {
  try {
    const { callId } = req.params;
    const callData = webrtcService.getCall(callId);

    if (!callData) {
      return res.status(404).json({ 
        success: false,
        message: 'Call not found' 
      });
    }

    // Only call initiator or participants can end the call
    if (!callData.participants.includes(req.user.id)) {
      return res.status(403).json({ 
        success: false,
        message: 'Not a participant in this call' 
      });
    }

    const endedCall = webrtcService.endCall(callId);

    // Update call record
    await Call.update(
      { 
        status: 'ended',
        endedAt: new Date(),
        duration: Math.floor((new Date() - new Date(endedCall.createdAt)) / 1000)
      },
      { where: { id: callId } }
    );
    
    res.json({
      success: true,
      message: 'Call ended successfully',
      data: {
        callData: endedCall 
      }
    });
  } catch (error) {
    console.error('End call error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to end call' 
    });
  }
});

// Get call status
router.get('/:callId', auth, async (req, res) => {
  try {
    const { callId } = req.params;
    const callData = webrtcService.getCall(callId);
    
    if (!callData) {
      return res.status(404).json({ 
        success: false,
        message: 'Call not found' 
      });
    }

    res.json({
      success: true,
      data: {
        call: callData
      }
    });
  } catch (error) {
    console.error('Get call error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to get call info' 
    });
  }
});

// Get call history for conversation
router.get('/conversations/:conversationId/history', auth, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    // Verify user has access to conversation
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

    const { count, rows: calls } = await Call.findAndCountAll({
      where: { conversationId },
      include: [
        {
          model: Call.sequelize.models.User,
          as: 'initiator',
          attributes: ['id', 'username', 'avatar']
        },
        {
          model: Call.sequelize.models.User,
          as: 'recipient',
          attributes: ['id', 'username', 'avatar']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      success: true,
      data: {
        calls,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get call history error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch call history' 
    });
  }
});

module.exports = router;