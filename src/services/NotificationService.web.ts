export function initializeNotifications(): void {
    console.log('Mock Notifications: Initialized');
}

export function scheduleReviewReminder(): void {
    console.log('Mock Notifications: Scheduled daily review reminder');
}

export function showImmediateNotification(
    title: string,
    message: string,
): void {
    console.log('Mock Notifications: Show immediate notification', { title, message });
}

export function cancelAllNotifications(): void {
    console.log('Mock Notifications: Cancel all notifications');
}
