/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * app.json に、Google のスマホ用のクライアントで戻るスキーム（クライアント ID を逆にしたもの）を加えます。
 * Android は、認可画面からアプリへ戻るスキームをアプリに登録しておく必要があるためです（iOS の認証セッションは登録しなくても戻れる）。
 *
 * @param {{ config: Record<string, unknown> }} context - app.json の内容
 * @returns {Record<string, unknown>} アプリの設定
 */
module.exports = ({ config }) => {
  const googleClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
  if (!googleClientId) return config;
  const googleScheme = googleClientId.split('.').reverse().join('.');
  return { ...config, scheme: [config.scheme, googleScheme] };
};
