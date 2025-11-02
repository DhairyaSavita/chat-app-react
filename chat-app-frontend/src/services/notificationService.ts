class NotificationService {
  async initialize(): Promise<boolean> {
    console.log('Push notifications disabled for development');
    return false;
  }

  async subscribeToPushNotifications(userId: string): Promise<boolean> {
    console.log('Push notifications disabled');
    return false;
  }

  async showLocalNotification(title: string, options?: NotificationOptions): Promise<void> {
    console.log('Local notifications disabled');
  }

  isPushSupported(): boolean {
    return false;
  }

  async isSubscribed(): Promise<boolean> {
    return false;
  }

  async unsubscribe(): Promise<boolean> {
    return true;
  }
}

export default new NotificationService();