/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * app.json に、Google の iOS 用のクライアントで戻るスキーム（クライアント ID を逆にしたもの）を加えます。
 * Android は Google がカスタムスキームを受け付けないため、アプリリンク（https）で戻ります（スキームは加えない）。
 *
 * @param {{ config: Record<string, unknown> }} context - app.json の内容
 * @returns {Record<string, unknown>} アプリの設定
 */
module.exports = ({ config }) => {
  const googleClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (!googleClientId) return config;
  return { ...config, scheme: [config.scheme, googleClientId.split('.').reverse().join('.')] };
};
