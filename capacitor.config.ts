import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.shuttlequest.app',
  appName: 'ShuttleQuest',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
