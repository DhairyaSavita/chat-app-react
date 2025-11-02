// Global type declarations to fix Uint8Array issues
interface Uint8ArrayConstructor {
  new (length: number): Uint8Array;
  new (array: ArrayLike<number> | ArrayBufferLike): Uint8Array;
  new (buffer: ArrayBufferLike, byteOffset?: number, length?: number): Uint8Array;
  from(arrayLike: ArrayLike<number>): Uint8Array;
}

// Extend ServiceWorkerRegistration for better type support
interface ServiceWorkerRegistration {
  readonly pushManager: PushManager;
}

// PushManager interface extension
interface PushManager {
  subscribe(options?: PushSubscriptionOptionsInit): Promise<PushSubscription>;
  getSubscription(): Promise<PushSubscription | null>;
  permissionState(options?: PushSubscriptionOptionsInit): Promise<PermissionState>;
}

// PushSubscription interface extension
interface PushSubscription {
  readonly endpoint: string;
  readonly expirationTime: number | null;
  readonly options?: PushSubscriptionOptionsInit;
  getKey(name: PushEncryptionKeyName): ArrayBuffer | null;
  toJSON(): PushSubscriptionJSON;
  unsubscribe(): Promise<boolean>;
}

interface PushSubscriptionJSON {
  endpoint?: string;
  expirationTime?: number | null;
  keys?: Record<string, string>;
}