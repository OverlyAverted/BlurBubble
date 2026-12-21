const config = {
  appId: 'com.blurbubble.shield',
  appName: 'BlurBubble',
  webDir: 'dist',
  server: {
    androidScheme: 'https' as const,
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
