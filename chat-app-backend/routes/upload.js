const express = require('express');
const auth = require('../middleware/auth');
const { upload, handleUploadError } = require('../middleware/upload');
const cloudinary = require('../config/cloudinary');
const { Message, ConversationUser } = require('../models');
const sharp = require('sharp');

const router = express.Router();

// Upload file and create message
router.post('/', auth, upload.single('file'), handleUploadError, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false,
        message: 'No file uploaded' 
      });
    }

    const { conversationId, content } = req.body;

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

    let fileUrl, thumbnailUrl, fileName = req.file.originalname;

    // Upload to Cloudinary based on file type
    if (req.file.mimetype.startsWith('image/')) {
      // Upload original image
      const imageResult = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            resource_type: 'image',
            folder: 'chat-app/images',
            transformation: [
              { quality: 'auto', fetch_format: 'auto' }
            ]
          },
          (error, result) => error ? reject(error) : resolve(result)
        ).end(req.file.buffer);
      });

      fileUrl = imageResult.secure_url;

      // Create thumbnail for images
      try {
        const thumbnailBuffer = await sharp(req.file.buffer)
          .resize(200, 200, { fit: 'inside' })
          .jpeg({ quality: 80 })
          .toBuffer();

        const thumbnailResult = await new Promise((resolve, reject) => {
          cloudinary.uploader.upload_stream(
            {
              resource_type: 'image',
              folder: 'chat-app/thumbnails'
            },
            (error, result) => error ? reject(error) : resolve(result)
          ).end(thumbnailBuffer);
        });

        thumbnailUrl = thumbnailResult.secure_url;
      } catch (thumbnailError) {
        console.error('Thumbnail creation failed:', thumbnailError);
        thumbnailUrl = fileUrl; // Fallback to original image
      }

    } else if (req.file.mimetype.startsWith('video/')) {
      const videoResult = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            resource_type: 'video',
            folder: 'chat-app/videos'
          },
          (error, result) => error ? reject(error) : resolve(result)
        ).end(req.file.buffer);
      });

      fileUrl = videoResult.secure_url;

    } else if (req.file.mimetype.startsWith('audio/')) {
      const audioResult = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            resource_type: 'video', // Cloudinary treats audio as video
            folder: 'chat-app/audio'
          },
          (error, result) => error ? reject(error) : resolve(result)
        ).end(req.file.buffer);
      });

      fileUrl = audioResult.secure_url;

    } else {
      // For other file types (PDF, documents, etc.)
      const fileResult = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            resource_type: 'auto',
            folder: 'chat-app/files'
          },
          (error, result) => error ? reject(error) : resolve(result)
        ).end(req.file.buffer);
      });

      fileUrl = fileResult.secure_url;
    }

    const message = await Message.create({
      conversationId,
      senderId: req.user.id,
      content: content || '',
      messageType: getMessageType(req.file.mimetype),
      fileUrl,
      fileName,
      fileSize: req.file.size,
      thumbnailUrl
    });

    // Update conversation's last message timestamp
    await Message.sequelize.models.Conversation.update(
      { lastMessageAt: new Date() },
      { where: { id: conversationId } }
    );

    const populatedMessage = await Message.findByPk(message.id, {
      include: [
        {
          model: Message.sequelize.models.User,
          as: 'sender',
          attributes: ['id', 'username', 'avatar']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'File uploaded successfully',
      data: {
        message: populatedMessage
      }
    });

  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({ 
      success: false,
      message: 'File upload failed' 
    });
  }
});

function getMessageType(mimetype) {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('video/')) return 'video';
  if (mimetype.startsWith('audio/')) return 'audio';
  return 'file';
}

module.exports = router;