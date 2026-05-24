// Web Push Notification Helper
// In production, integrate with services like Firebase Cloud Messaging (FCM) or OneSignal

const sendPushNotification = async (userId, notification) => {
  try {
    // This is a placeholder implementation
    // In production, you would:
    // 1. Store user's push subscription in database
    // 2. Use web-push library to send notifications
    // 3. Integrate with FCM or similar service

    console.log(`Sending push notification to user ${userId}:`, notification);

    // Example structure for push notification:
    const pushPayload = {
      title: notification.title || 'RoamMate',
      body: notification.message,
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      data: {
        url: notification.url || '/',
        type: notification.type,
        relatedId: notification.relatedId
      },
      actions: notification.actions || []
    };

    // In production, send via web-push or FCM
    // await webpush.sendNotification(subscription, JSON.stringify(pushPayload));

    return { success: true };
  } catch (error) {
    console.error('Push Notification Error:', error);
    return { success: false, error: error.message };
  }
};

// Notification types and their configurations
const NOTIFICATION_TYPES = {
  trip_request: {
    title: 'New Trip Request',
    getBody: (data) => `${data.userName} wants to join your trip to ${data.tripName}`,
    url: (data) => `/trips/${data.tripId}`
  },
  message: {
    title: 'New Message',
    getBody: (data) => `${data.senderName}: ${data.preview}`,
    url: (data) => `/messages/${data.conversationId}`
  },
  emergency: {
    title: '🚨 Emergency Alert',
    getBody: (data) => `${data.userName} has triggered an SOS alert!`,
    url: (data) => `/emergency/${data.emergencyId}`,
    urgent: true
  },
  review: {
    title: 'New Review',
    getBody: (data) => `${data.reviewerName} left you a review`,
    url: () => '/profile'
  },
  achievement: {
    title: '🏆 Achievement Unlocked!',
    getBody: (data) => `You earned: ${data.achievementName}`,
    url: () => '/passport'
  }
};

// Send notification based on type
const sendTypedNotification = async (userId, type, data) => {
  const config = NOTIFICATION_TYPES[type];
  
  if (!config) {
    console.error(`Unknown notification type: ${type}`);
    return { success: false };
  }

  const notification = {
    title: config.title,
    message: config.getBody(data),
    url: config.url(data),
    type,
    relatedId: data.relatedId,
    urgent: config.urgent || false
  };

  return await sendPushNotification(userId, notification);
};

module.exports = {
  sendPushNotification,
  sendTypedNotification,
  NOTIFICATION_TYPES
};
