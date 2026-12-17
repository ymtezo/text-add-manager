/**
 * Date Utilities
 */

/**
 * Format date as YYYY-MM-DD for daily note filename
 */
export function formatDateForFilename(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * Format time as HH:MM for display
 */
export function formatTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

/**
 * Get today's date string
 */
export function getToday(): string {
    return formatDateForFilename(new Date());
}

/**
 * Parse date string (YYYY-MM-DD) to Date object
 */
export function parseDateString(dateStr: string): Date {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
}

/**
 * Check if current time is within review window (17:00-18:30)
 */
export function isReviewTime(): boolean {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();

    // 17:00 = 1020 minutes, 18:30 = 1110 minutes
    const currentMinutes = hours * 60 + minutes;
    return currentMinutes >= 1020 && currentMinutes <= 1110;
}

/**
 * Get display date in Japanese format
 */
export function formatDateJapanese(date: Date): string {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
    const weekday = weekdays[date.getDay()];
    return `${year}年${month}月${day}日(${weekday})`;
}
