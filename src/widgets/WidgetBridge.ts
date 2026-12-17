/**
 * Widget Bridge Module
 * Provides native bridging for Android/iOS home screen widgets
 */
import { NativeModules, Platform } from 'react-native';

// Native module interface
interface WidgetBridgeInterface {
    updateSearchWidget(): Promise<void>;
    updateAddWidget(): Promise<void>;
    refreshAllWidgets(): Promise<void>;
}

// Get native module (will be implemented in native code)
const WidgetBridge: WidgetBridgeInterface | null =
    NativeModules.WidgetBridge || null;

/**
 * Update the search widget with latest data
 */
export async function updateSearchWidget(): Promise<boolean> {
    if (!WidgetBridge) {
        console.log('Widget bridge not available on this platform');
        return false;
    }

    try {
        await WidgetBridge.updateSearchWidget();
        return true;
    } catch (error) {
        console.error('Failed to update search widget:', error);
        return false;
    }
}

/**
 * Update the add/input widget with latest data
 */
export async function updateAddWidget(): Promise<boolean> {
    if (!WidgetBridge) {
        console.log('Widget bridge not available on this platform');
        return false;
    }

    try {
        await WidgetBridge.updateAddWidget();
        return true;
    } catch (error) {
        console.error('Failed to update add widget:', error);
        return false;
    }
}

/**
 * Refresh all widgets
 */
export async function refreshAllWidgets(): Promise<boolean> {
    if (!WidgetBridge) {
        console.log('Widget bridge not available on this platform');
        return false;
    }

    try {
        await WidgetBridge.refreshAllWidgets();
        return true;
    } catch (error) {
        console.error('Failed to refresh widgets:', error);
        return false;
    }
}

/**
 * Check if widgets are supported on this platform
 */
export function isWidgetSupported(): boolean {
    return Platform.OS === 'android' || Platform.OS === 'ios';
}
