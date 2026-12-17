import BackgroundFetch from "react-native-background-fetch";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { autoSync, GitConfig } from "./GitService";

const GIT_CONFIG_STORAGE_KEY = '@git_config';

export const loadGitConfig = async (): Promise<GitConfig | null> => {
    try {
        const saved = await AsyncStorage.getItem(GIT_CONFIG_STORAGE_KEY);
        if (saved) {
            return JSON.parse(saved) as GitConfig;
        }
    } catch (error) {
        console.error('Failed to load git config:', error);
    }
    return null;
};

export const initBackgroundSync = async () => {
  const status = await BackgroundFetch.configure({
    minimumFetchInterval: 15, // 15 minutes is minimum on Android
    stopOnTerminate: false,
    startOnBoot: true,
    enableHeadless: true,
  }, async (taskId) => {
    console.log('[BackgroundFetch] taskId: ', taskId);

    // Perform sync
    try {
        const config = await loadGitConfig();
        if (config && config.repoUrl && config.token) {
            const result = await autoSync(config);
            console.log('[BackgroundFetch] Sync result: ', result.message);
        } else {
            console.log('[BackgroundFetch] No Git config found, skipping sync.');
        }
    } catch (e) {
        console.error('[BackgroundFetch] Sync failed', e);
    }

    BackgroundFetch.finish(taskId);
  }, async (taskId) => {
    console.warn('[BackgroundFetch] TIMEOUT taskId: ', taskId);
    BackgroundFetch.finish(taskId);
  });

  return status;
}

// Headless task for when app is terminated
export const backgroundFetchHeadlessTask = async (event: any) => {
    const taskId = event.taskId;
    console.log('[BackgroundFetch HeadlessTask] start: ', taskId);

    try {
        const config = await loadGitConfig();
        if (config && config.repoUrl && config.token) {
            const result = await autoSync(config);
            console.log('[BackgroundFetch HeadlessTask] Sync result: ', result.message);
        }
    } catch (e) {
        console.error('[BackgroundFetch HeadlessTask] error: ', e);
    }

    BackgroundFetch.finish(taskId);
}
