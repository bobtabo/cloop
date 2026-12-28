/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Provider, type CodeOf } from '@cloop/shared';

/** ソーシャルログインのプロバイダー（区分値のコード、表示名は Provider.label で取る）。 */
export const authProviders = Provider.codes;
export type AuthProvider = CodeOf<typeof Provider>;
