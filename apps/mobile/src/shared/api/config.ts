/** ローカルのバックエンド（pnpm backend）の API。iOS のシミュレーターからだけ届く。 */
const LOCAL_API_BASE_URL = 'http://localhost:8787/api';

/**
 * API の URL（末尾の `/api` まで）。環境変数 EXPO_PUBLIC_API_BASE_URL で決める。
 * 実機からローカルのバックエンドにつなぐときは、ngrok の HTTPS の URL を入れる（README を参照）。
 * 値はアプリの JavaScript に埋め込まれる（秘密の値は入れない）。
 */
export const apiBaseUrl: string = process.env.EXPO_PUBLIC_API_BASE_URL || LOCAL_API_BASE_URL;
