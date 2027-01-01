/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';

import { BADGE_TONES, type BadgeTone } from '../lib/badge-tones';
import { cx } from '../lib/cx';

type StatusBadgeProps = {
  /** 色 */
  tone: BadgeTone;
  /** 表示する文言 */
  children: ReactNode;
};

/**
 * 状態を表す小さなバッジのコンポーネントです。
 *
 * @param props - 色・文言
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function StatusBadge({ tone, children }: StatusBadgeProps) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap',
        BADGE_TONES[tone],
      )}
    >
      {children}
    </span>
  );
}
