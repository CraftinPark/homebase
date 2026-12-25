import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.craftinpark.homebase',
  appName: 'Homebase',
  webDir: 'dist',
  backgroundColor: '#121212',
  ios: { contentInset: 'never' }, // the page keeps clear of the notch by itself
};
export default config;
