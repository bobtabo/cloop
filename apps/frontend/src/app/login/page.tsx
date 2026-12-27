/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { LoginScreen } from '@/features/auth';
import { AppShell } from '@/shared/components';

/**
 * ログインの画面のコンポーネントです。
 *
 * @returns 描画する要素
 */
export default function LoginPage() {
  return (
    <AppShell>
      <LoginScreen />
    </AppShell>
  );
}
