/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { cx } from '@/shared/lib/cx';

/** 環境ごとの名前と色（本番は出さない）。 */
const ENVIRONMENTS: Readonly<Record<string, { label: string; className: string }>> = {
  staging: { label: 'Staging', className: 'bg-blue-600' },
  develop: { label: 'Develop', className: 'bg-violet-600' },
  local: { label: 'Local', className: 'bg-emerald-600' },
};

/**
 * いまの環境を、ヘッダーに目立つバッジで出すコンポーネントです。
 * 環境は `NEXT_PUBLIC_APP_ENV` で決め、本番（production）と、設定が無いときは出しません。
 *
 * @returns 描画する要素（出さないときは null）
 * @author satoshi.nagashiba@gmail.com
 */
export function EnvironmentBadge() {
  const environment = ENVIRONMENTS[process.env.NEXT_PUBLIC_APP_ENV ?? ''];
  if (!environment) return null;
  return (
    <span
      className={cx(
        'rounded-md px-3 py-1 text-sm font-bold tracking-wider text-white uppercase shadow-control',
        environment.className,
      )}
    >
      {environment.label}
    </span>
  );
}
