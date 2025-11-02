const express = require('express');
const auth = require('../middleware/auth');
const { User } = require('../models');
const { Op } = require('sequelize');

const router = express.Router();

// Get all users
router.get('/', auth, async (req, res) => {
  try {
    const users = await User.findAll({
      where: {
        id: { [Op.ne]: req.user.id }
      },
      attributes: ['id', 'username', 'email', 'avatar', 'isOnline', 'lastSeen'],
      order: [['username', 'ASC']]
    });
    
    res.json({
      success: true,
      data: { users }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch users' 
    });
  }
});

module.exports = router;