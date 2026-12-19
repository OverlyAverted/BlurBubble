/// <reference types="vite/client" />
export {};

declare global {
  interface DetectedFaceShape {
    boundingBox: DOMRectReadOnly;
  }

  interface FaceDetectorLike {
    detect(image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement | ImageBitmap): Promise<DetectedFaceShape[]>;
  }

  interface FaceDetectorConstructorLike {
    new (options?: { fastMode?: boolean; maxDetectedFaces?: number }): FaceDetectorLike;
  }

  interface BluetoothDeviceLike {
    id?: string;
    name?: string;
    gatt?: {
      connected: boolean;
      connect(): Promise<unknown>;
      disconnect(): void;
    };
  }

  interface BluetoothApiLike {
    requestDevice(options: {
      acceptAllDevices?: boolean;
      optionalServices?: Array<string | number>;
      filters?: Array<Record<string, unknown>>;
    }): Promise<BluetoothDeviceLike>;
  }

  interface WebSerialPortLike {
    open(options: { baudRate: number }): Promise<void>;
    close(): Promise<void>;
    readable: ReadableStream<Uint8Array> | null;
    writable: WritableStream<Uint8Array> | null;
  }

  interface WebSerialApiLike {
    requestPort(options?: { filters?: Array<{ usbVendorId?: number; usbProductId?: number }> }): Promise<WebSerialPortLike>;
  }

  interface SpeechRecognitionLike {
    continuous: boolean;
    interimResults: boolean;
    maxAlternatives?: number;
    lang: string;
    onstart?: (() => void) | null;
    onresult: ((event: unknown) => void) | null;
    onerror: ((event: unknown) => void) | null;
    onend: (() => void) | null;
    start(): void;
    stop(): void;
  }

  interface SpeechRecognitionConstructorLike {
    new (): SpeechRecognitionLike;
  }

  interface Window {
    webkitAudioContext?: typeof AudioContext;
    FaceDetector?: FaceDetectorConstructorLike;
    SpeechRecognition?: SpeechRecognitionConstructorLike;
    webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
  }

  interface Navigator {
    bluetooth?: BluetoothApiLike;
    serial?: WebSerialApiLike;
  }

  interface HTMLVideoElement {
    requestVideoFrameCallback?: (callback: (now: DOMHighResTimeStamp, metadata: unknown) => void) => number;
    cancelVideoFrameCallback?: (handle: number) => void;
  }
}
