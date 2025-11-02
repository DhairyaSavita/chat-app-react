const Joi = require('joi');

const authValidation = {
  register: Joi.object({
    username: Joi.string().alphanum().min(3).max(30).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required()
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  })
};

const chatValidation = {
  createConversation: Joi.object({
    participantId: Joi.string().uuid().required()
  }),

  createGroup: Joi.object({
    groupName: Joi.string().min(1).max(100).required(),
    participants: Joi.array().items(Joi.string().uuid()).min(1).required()
  }),

  sendMessage: Joi.object({
    content: Joi.string().max(5000).required(),
    replyToId: Joi.string().uuid().optional()
  })
};

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }
    next();
  };
};

module.exports = {
  authValidation,
  chatValidation,
  validate
};