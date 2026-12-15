export interface BlurBubbleCapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  bundledWebRuntime?: boolean;
  server: {
    androidScheme: 'https' | 'http';
    cleartext?: boolean;
  };
  ios: {
    contentInset: 'automatic' | 'scrollableAxes' | 'never' | 'always';
    allowsLinkPreview: boolean;
  };
  android: {
    allowMixedContent: boolean;
    backgroundColor: string;
  };
  plugins: {
    BlurBubbleBleBridge: {
      serviceUuidCompact: string;
      serviceUuidExtended: string;
      manufacturerId: string;
      rotationEpochSeconds: number;
      childEpochSeconds: number;
    };
  };
}

const config: BlurBubbleCapacitorConfig = {
  appId: 'com.blurbubble.shield',
  appName: 'BlurBubble',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  ios: {
    contentInset: 'always',
    allowsLinkPreview: false,
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#020617',
  },
  plugins: {
    BlurBubbleBleBridge: {
      serviceUuidCompact: '0xFE69',
      serviceUuidExtended: '0xFD70',
      manufacturerId: '0x04BB',
      rotationEpochSeconds: 300,
      childEpochSeconds: 90,
    },
  },
};

export default config;
