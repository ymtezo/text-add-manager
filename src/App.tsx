import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import HomeScreen from '@screens/HomeScreen';
import DailyNoteScreen from '@screens/DailyNoteScreen';
import ReviewScreen from '@screens/ReviewScreen';
import SearchScreen from '@screens/SearchScreen';
import GitSettingsScreen from '@screens/GitSettingsScreen';
import DirectorySetupScreen from '@screens/DirectorySetupScreen';
import { initBackgroundSync } from './services/BackgroundSyncService';
import { checkAndUpdateApp } from './services/UpdateService';

export type RootStackParamList = {
    Home: undefined;
    DailyNote: { date: string };
    Review: undefined;
    Search: { query?: string };
    GitSettings: undefined;
    DirectorySetup: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const App: React.FC = () => {
    React.useEffect(() => {
        initBackgroundSync();

        // Auto update check for Android
        // In real production, this URL would be fetched dynamically from an API or GitHub Release
        const latestApkUrl = 'https://github.com/recov/android-text-add-manager/releases/latest/download/app-release.apk';
        const versionTag = 'v1.0.1'; // Mock version
        // checkAndUpdateApp(latestApkUrl, versionTag);
        // Commented out by default to avoid prompt on every launch during development
    }, []);

    return (
        <SafeAreaProvider>
            <NavigationContainer>
                <Stack.Navigator
                    initialRouteName="Home"
                    screenOptions={{
                        headerStyle: {
                            backgroundColor: '#1a1a2e',
                        },
                        headerTintColor: '#eee',
                        headerTitleStyle: {
                            fontWeight: 'bold',
                        },
                        contentStyle: {
                            backgroundColor: '#16213e',
                        },
                    }}>
                    <Stack.Screen
                        name="Home"
                        component={HomeScreen}
                        options={{ title: 'Text Add Manager' }}
                    />
                    <Stack.Screen
                        name="DailyNote"
                        component={DailyNoteScreen}
                        options={({ route }) => ({ title: route.params.date })}
                    />
                    <Stack.Screen
                        name="Review"
                        component={ReviewScreen}
                        options={{
                            title: '振り返り',
                            presentation: 'modal',
                            headerShown: false,
                        }}
                    />
                    <Stack.Screen
                        name="Search"
                        component={SearchScreen}
                        options={{ title: '検索' }}
                    />
                    <Stack.Screen
                        name="GitSettings"
                        component={GitSettingsScreen}
                        options={{ title: 'Git設定' }}
                    />
                    <Stack.Screen
                        name="DirectorySetup"
                        component={DirectorySetupScreen}
                        options={{ title: 'ディレクトリ設定' }}
                    />
                </Stack.Navigator>
            </NavigationContainer>
        </SafeAreaProvider>
    );
};

export default App;


