/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { UserRound } from 'lucide-react';

/**
 * 管理者のアバターのコンポーネントです。
 * いまは認証につながないため、人の形のアイコンを出します。
 *
 * @param props - 一辺の大きさ（px）
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function Avatar({ size }: { size: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"
    >
      <UserRound style={{ width: size * 0.55, height: size * 0.55 }} strokeWidth={2} />
    </span>
  );
}
