/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// 端末の機能（通信の状態・安全な保存領域）を、テスト用の偽物にする
jest.mock('@react-native-community/netinfo', () => require('@react-native-community/netinfo/jest/netinfo-mock.js'));

jest.mock('expo-secure-store', () => {
  const items = new Map<string, string>();
  return {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY',
    getItemAsync: jest.fn(async (key: string) => items.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      items.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      items.delete(key);
    }),
    __items: items,
  };
});

// ソーシャルログインのクライアント ID（Amazon は未設定にして、押せないことを確かめる）
process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = 'test-google.apps.googleusercontent.com';
process.env.EXPO_PUBLIC_LINE_CHANNEL_ID = 'test-line';
process.env.EXPO_PUBLIC_AMAZON_CLIENT_ID = '';

// 乱数・ハッシュは Node.js の crypto で作る
jest.mock('expo-crypto', () => {
  // スマホのテストには Node.js の型を入れていないため、使うところだけ型を書く
  const nodeCrypto = jest.requireActual<{
    randomBytes: (count: number) => Uint8Array;
    randomUUID: () => string;
    createHash: (algorithm: string) => { update: (data: string) => { digest: (encoding: string) => string } };
  }>('crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    CryptoEncoding: { BASE64: 'base64', HEX: 'hex' },
    getRandomBytes: (count: number) => new Uint8Array(nodeCrypto.randomBytes(count)),
    randomUUID: () => nodeCrypto.randomUUID(),
    digestStringAsync: async (_algorithm: string, data: string, options?: { encoding?: 'base64' | 'hex' }) =>
      nodeCrypto
        .createHash('sha256')
        .update(data)
        .digest(options?.encoding ?? 'hex'),
  };
});

// 認可画面・アプリ内のブラウザは開かず、テストで結果を決める
jest.mock('expo-web-browser', () => ({
  openAuthSessionAsync: jest.fn(),
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));
