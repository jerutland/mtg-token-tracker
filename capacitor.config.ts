import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mtgtokentracker.app',
  appName: 'MTG Token Tracker',
  webDir: 'dist',
  android: {
    backgroundColor: '#0A0C10',
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#0A0C10',
    },
  },
};

export default config;
