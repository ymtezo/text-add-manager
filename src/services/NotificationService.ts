/**
 * Notification Service for scheduled review reminders
 * Triggers forced popup between 17:00-18:30
 */
import PushNotification from 'react-native-push-notification';
import { Platform } from 'react-native';

// Channel ID for Android
const CHANNEL_ID = 'review-reminder';
const CHANNEL_NAME = '振り返りリマインダー';

/**
 * Initialize notification channels (required for Android)
 */
export function initializeNotifications(): void {
    PushNotification.configure({
        onNotification: function (notification) {
            console.log('NOTIFICATION:', notification);
            // Handle notification tap - navigate to review screen
            // This will be handled by the navigation ref in App.tsx
        },

        // iOS permissions
        permissions: {
            alert: true,
            badge: true,
            sound: true,
        },

        popInitialNotification: true,
        requestPermissions: Platform.OS === 'ios',
    });

    // Create notification channel for Android
    PushNotification.createChannel(
        {
            channelId: CHANNEL_ID,
            channelName: CHANNEL_NAME,
            channelDescription: '毎日の振り返りリマインダー',
            playSound: true,
            soundName: 'default',
            importance: 4, // High importance for heads-up notification
            vibrate: true,
        },
        (created) => console.log(`Notification channel created: ${created}`),
    );
}

/**
 * Schedule daily review reminder
 * Will trigger at 17:00 every day
 */
export function scheduleReviewReminder(): void {
    // Cancel any existing scheduled notifications
    PushNotification.cancelAllLocalNotifications();

    // Get today's 17:00
    const now = new Date();
    const scheduledTime = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        17, // 17:00
        0,
        0,
    );

    // If it's already past 17:00, schedule for tomorrow
    if (now > scheduledTime) {
        scheduledTime.setDate(scheduledTime.getDate() + 1);
    }

    PushNotification.localNotificationSchedule({
        channelId: CHANNEL_ID,
        title: '🌙 振り返りの時間です',
        message: '今日の振り返りをしましょう',
        date: scheduledTime,
        repeatType: 'day', // Repeat daily
        allowWhileIdle: true,

        // Android specific
        importance: 'high',
        priority: 'high',
        visibility: 'public',

        // Make it a full-screen intent for forced popup effect
        fullScreenIntent: true,

        // Custom data to identify the notification
        userInfo: {
            type: 'review',
        },
    });

    console.log(`Review reminder scheduled for: ${scheduledTime}`);
}

/**
 * Show immediate notification (for testing)
 */
export function showImmediateNotification(
    title: string,
    message: string,
): void {
    PushNotification.localNotification({
        channelId: CHANNEL_ID,
        title,
        message,
        importance: 'high',
        priority: 'high',
    });
}

/**
 * Cancel all scheduled notifications
 */
export function cancelAllNotifications(): void {
    PushNotification.cancelAllLocalNotifications();
}
