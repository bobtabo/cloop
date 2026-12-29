/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';

/** Google の認可画面へ移る前に覚えておく値（戻ってきたときに確かめる）。 */
export type PendingAuthorization = {
  state: string;
  codeVerifier: string;
  nonce: string;
  redirectUri: string;
};

/** Google の認可画面から戻ってきた結果。 */
export type AuthorizationResult =
  | { type: 'authorized'; authorization: components['schemas']['AdminAuthorization'] }
  | { type: 'cancelled' }
  | { type: 'failed' };
