/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { cx } from '@/shared/lib/cx';

/** 環境ごとの名前と色（本番は出さない）。 */
const ENVIRONMENTS = [
  { label: 'Staging', className: 'bg-blue-600' },
  { label: 'Develop', className: 'bg-violet-600' },
  { label: 'Local', className: 'bg-emerald-600' },
] as const;

/**
 * いまの環境を、ヘッダーに目立つバッジで出すコンポーネントです。
 * どの環境かの切り替えは後で入れるため、いまは 3 つを並べて出します。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function EnvironmentBadge() {
  return (
    <div className="flex items-center gap-2">
      {ENVIRONMENTS.map((environment) => (
        <span
          key={environment.label}
          className={cx(
            'rounded-md px-3 py-1 text-sm font-bold tracking-wider text-white uppercase shadow-control',
            environment.className,
          )}
        >
          {environment.label}
        </span>
      ))}
    </div>
  );
}
