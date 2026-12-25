import { createHash, randomBytes } from 'node:crypto';

import type { RefreshTokenGenerator } from '../../application/port/auth';

/** リフレッシュトークンの値のバイト数（256 ビットの乱数）。 */
const TOKEN_BYTES = 32;

/** リフレッシュトークンの値（URL に使える Base64）と、その SHA-256（16 進数。DB の token_hash）。#28 */
export const refreshTokenGenerator: RefreshTokenGenerator = {
  generate: () => randomBytes(TOKEN_BYTES).toString('base64url'),
  hash: (token) => createHash('sha256').update(token, 'utf8').digest('hex'),
};
