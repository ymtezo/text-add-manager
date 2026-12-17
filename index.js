import { AppRegistry } from 'react-native';
import App from './src/App';
import { name as appName } from './app.json';
import BackgroundFetch from "react-native-background-fetch";
import { backgroundFetchHeadlessTask } from './src/services/BackgroundSyncService';

AppRegistry.registerComponent(appName, () => App);

// Register headless task
BackgroundFetch.registerHeadlessTask(backgroundFetchHeadlessTask);
