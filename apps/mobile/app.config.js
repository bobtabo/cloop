/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * app.json に、Google のスマホ用のクライアントで戻るスキーム（クライアント ID を逆にしたもの）を加えます。
 * 認可画面からアプリへ戻るスキームを、iOS 用・Android 用のクライアント ID ごとにアプリに登録します。
 *
 * @param {{ config: Record<string, unknown> }} context - app.json の内容
 * @returns {Record<string, unknown>} アプリの設定
 */
module.exports = ({ config }) => {
  const googleSchemes = [process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID, process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID]
    .filter((clientId) => Boolean(clientId))
    .map((clientId) => clientId.split('.').reverse().join('.'));
  if (googleSchemes.length === 0) return config;
  return { ...config, scheme: [config.scheme, ...new Set(googleSchemes)] };
};
