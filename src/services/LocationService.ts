/**
 * Location Service for getting user's current location
 */
import Geolocation from '@react-native-community/geolocation';
import { PermissionsAndroid, Platform } from 'react-native';

export interface LocationInfo {
    latitude: number;
    longitude: number;
    displayName: string;
}

/**
 * Request location permission
 */
export async function requestLocationPermission(): Promise<boolean> {
    if (Platform.OS === 'android') {
        try {
            const granted = await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
                {
                    title: '位置情報の許可',
                    message: '振り返り機能で現在地を記録するために位置情報へのアクセスが必要です',
                    buttonNeutral: '後で',
                    buttonNegative: 'キャンセル',
                    buttonPositive: 'OK',
                },
            );
            return granted === PermissionsAndroid.RESULTS.GRANTED;
        } catch (err) {
            console.warn(err);
            return false;
        }
    }
    // iOS handles permission automatically through Info.plist
    return true;
}

/**
 * Get current location
 */
export function getCurrentLocation(): Promise<LocationInfo | null> {
    return new Promise((resolve) => {
        Geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;

                // Try to get display name via reverse geocoding
                const displayName = await reverseGeocode(latitude, longitude);

                resolve({
                    latitude,
                    longitude,
                    displayName,
                });
            },
            (error) => {
                console.error('Error getting location:', error);
                resolve(null);
            },
            {
                enableHighAccuracy: false,
                timeout: 15000,
                maximumAge: 10000,
            },
        );
    });
}

/**
 * Reverse geocode coordinates to display name
 * Uses Nominatim (OpenStreetMap) API - free, no API key required
 */
async function reverseGeocode(
    latitude: number,
    longitude: number,
): Promise<string> {
    try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=16&addressdetails=1`,
            {
                headers: {
                    'User-Agent': 'TextAddManager/1.0',
                },
            },
        );

        if (!response.ok) {
            return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
        }

        const data = await response.json();

        // Try to get a meaningful short location name
        const address = data.address;
        if (address) {
            // Prefer: neighbourhood > suburb > city > state
            const locationParts = [];
            if (address.neighbourhood) locationParts.push(address.neighbourhood);
            else if (address.suburb) locationParts.push(address.suburb);

            if (address.city) locationParts.push(address.city);
            else if (address.town) locationParts.push(address.town);
            else if (address.village) locationParts.push(address.village);

            if (locationParts.length > 0) {
                return locationParts.join(', ');
            }
        }

        return data.display_name?.split(',').slice(0, 2).join(', ') ||
            `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
    } catch (error) {
        console.error('Reverse geocoding failed:', error);
        return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
    }
}
