// Dummy mocks for native libraries in Web build
export const exists = async () => false;
export const mkdir = async () => {};
export const readFile = async () => '';
export const writeFile = async () => {};
export const readDir = async () => [];
export const unlink = async () => {};
export const stat = async () => ({ isFile: () => false, isDirectory: () => false, size: 0 });
export const DocumentDirectoryPath = '';

// react-native-push-notification mock
export const configure = () => {};
export const createChannel = () => {};
export const localNotificationSchedule = () => {};
export const localNotification = () => {};
export const cancelAllLocalNotifications = () => {};

// Default export as empty object/function helper
const mock = () => {};
mock.configure = configure;
mock.createChannel = createChannel;
mock.localNotificationSchedule = localNotificationSchedule;
mock.localNotification = localNotification;
mock.cancelAllLocalNotifications = cancelAllLocalNotifications;
mock.exists = exists;
mock.mkdir = mkdir;
mock.readFile = readFile;
mock.writeFile = writeFile;
mock.readDir = readDir;
mock.unlink = unlink;
mock.stat = stat;
mock.DocumentDirectoryPath = DocumentDirectoryPath;

export default mock;
