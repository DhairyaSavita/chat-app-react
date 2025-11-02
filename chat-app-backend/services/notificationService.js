class NotificationService {
  constructor() {
    this.subscriptions = new Map();
  }

  addSubscription(userId, subscription) {
    console.log('Subscription added for user:', userId);
  }

  removeSubscription(userId, endpoint) {
    console.log('Subscription removed for user:', userId);
  }

  async sendNotification(userId, payload) {
    console.log('Notification sent to user:', userId);
    return [];
  }
}

module.exports = {
  async sendNotification(toUserId, message) {
    console.log(`[Notification] To user ${toUserId}: ${message}`);
    return true;
  },
};