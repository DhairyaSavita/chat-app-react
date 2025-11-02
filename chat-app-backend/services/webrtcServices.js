const { v4: uuidv4 } = require('uuid');

class WebRTCService {
  constructor() {
    this.activeCalls = new Map();
  }

  createCall(initiatorId, recipientId, isVideo = false) {
    const callId = uuidv4();
    const callData = {
      callId,
      initiatorId,
      recipientId,
      isVideo,
      participants: [initiatorId],
      status: 'ringing',
      createdAt: new Date()
    };

    this.activeCalls.set(callId, callData);
    return callData;
  }

  getCall(callId) {
    return this.activeCalls.get(callId);
  }
}

module.exports = new WebRTCService();