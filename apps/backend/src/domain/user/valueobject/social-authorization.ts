/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';

/** クライアントの種類（その環境の cloop のクライアント ID を選ぶため）。 */
export type Platform = 'web' | 'ios' | 'android';

/** ソーシャルログインの認可の結果（クライアントがバックエンドに送る値）。 */
export type SocialAuthorization = {
  provider: Provider;
  platform: Platform;
  code: string;
  codeVerifier: string;
  redirectUri: string;
  /** ID トークンの検証に使う値（OIDC のプロバイダーは必須）。 */
  nonce: string | null;
};
