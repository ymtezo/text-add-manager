import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'react-native/Libraries/Utilities/codegenNativeComponent': path.resolve(__dirname, './src/services/mockCodegen'),
      'react-native-fs': path.resolve(__dirname, './src/services/mockNative'),
      'react-native-push-notification': path.resolve(__dirname, './src/services/mockNative'),
      '@react-native-community/geolocation': path.resolve(__dirname, './src/services/mockNative'),
      'react-native-safe-area-context': path.resolve(__dirname, './src/services/mockSafeArea'),
      'react-native-screens': path.resolve(__dirname, './src/services/mockScreens'),
      'react-native': 'react-native-web',
      '@': path.resolve(__dirname, './src'),
      '@screens': path.resolve(__dirname, './src/screens'),
      '@services': path.resolve(__dirname, './src/services'),
      '@utils': path.resolve(__dirname, './src/utils'),
    },
    extensions: ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.tsx', '.ts', '.jsx', '.js'],
  },
  optimizeDeps: {
    exclude: [
      'react-native-fs',
      'react-native-push-notification',
      '@react-native-community/geolocation'
    ],
    include: [
      'react-native-web',
      '@react-native/normalize-colors'
    ]
  },
  define: {
    global: 'window',
    __DEV__: JSON.stringify(true),
  },
});
