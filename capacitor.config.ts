import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.blurbubble.shield',
  appName: 'BlurBubble',
  webDir: 'dist',
  backgroundColor: '#020617',
  server: {
    androidScheme: 'https',
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#020617',
    scheme: 'BlurBubble',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#020617',
  },
  plugins: {
    SplashScreen: {
      backgroundColor: '#020617',
      showSpinner: false,
    },
    BlurBubbleBleBridge: {
      serviceUuidCompact: '0xFE69',
      serviceUuidExtended: '0xFD70',
      manufacturerId: '0x04BB',
    },
  },
};

export default config;
