import { AppRegistry } from 'react-native';
import App from './App';
import appJson from '../app.json';

// Register the app
AppRegistry.registerComponent(appJson.name, () => App);

// Render to the web root
AppRegistry.runApplication(appJson.name, {
  initialProps: {},
  rootTag: document.getElementById('root'),
});
