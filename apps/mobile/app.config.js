/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * app.json に、Google から戻るスキームを加えます。
 * iOS 用のクライアントはクライアント ID を逆にしたもの、Android 用のクライアントはパッケージ名で戻ります。
 *
 * @param {{ config: Record<string, any> }} context - app.json の内容
 * @returns {Record<string, unknown>} アプリの設定
 */
module.exports = ({ config }) => {
  const schemes = [config.scheme];
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (iosClientId) schemes.push(iosClientId.split('.').reverse().join('.'));
  if (process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID) schemes.push(config.android.package);
  return schemes.length === 1 ? config : { ...config, scheme: schemes };
};
