/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AuthCallback } from '@/features/auth';
import { AppShell } from '@/shared/components';

/**
 * ソーシャルログインの認可画面から戻るページです（#25）。
 *
 * @returns 描画する要素
 */
export default function AuthCallbackPage() {
  return (
    <AppShell>
      <AuthCallback />
    </AppShell>
  );
}
