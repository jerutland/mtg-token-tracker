import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mtgtokentracker.app',
  appName: 'MTG Token Tracker',
  webDir: 'dist',
  android: {
    backgroundColor: '#0D0B09',
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#0D0B09',
    },
  },
};

export default config;
