/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';

import { cx } from '../lib/cx';

/** バッジの色。 */
export type BadgeTone = 'green' | 'blue' | 'amber' | 'red' | 'gray';

/** 色ごとの見た目。 */
const TONES: Record<BadgeTone, string> = {
  green: 'bg-emerald-50 text-emerald-700',
  blue: 'bg-primary-soft text-primary',
  amber: 'bg-amber-50 text-amber-800',
  red: 'bg-red-50 text-red-700',
  gray: 'bg-stone-100 text-text-muted',
};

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
      className={cx('inline-flex items-center rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap', TONES[tone])}
    >
      {children}
    </span>
  );
}
