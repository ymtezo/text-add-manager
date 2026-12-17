export interface LocationInfo {
    latitude: number;
    longitude: number;
    displayName: string;
}

export async function requestLocationPermission(): Promise<boolean> {
    return true;
}

export function getCurrentLocation(): Promise<LocationInfo | null> {
    return new Promise((resolve) => {
        if (!navigator.geolocation) {
            resolve({
                latitude: 35.6586,
                longitude: 139.7454,
                displayName: '東京タワー付近 (Mock)',
            });
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                const displayName = await reverseGeocode(latitude, longitude);
                resolve({
                    latitude,
                    longitude,
                    displayName,
                });
            },
            (error) => {
                console.error('Error getting location in web:', error);
                resolve({
                    latitude: 35.6586,
                    longitude: 139.7454,
                    displayName: '東京タワー付近 (Mock)',
                });
            },
            {
                enableHighAccuracy: false,
                timeout: 5000,
                maximumAge: 10000,
            }
        );
    });
}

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
        const address = data.address;
        if (address) {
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
