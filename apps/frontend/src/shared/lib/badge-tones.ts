/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** 状態を表す色。 */
export type BadgeTone = 'green' | 'blue' | 'amber' | 'red' | 'gray';

/** 色ごとの見た目（状態のバッジと、絞り込みで選んだ状態に使う）。 */
export const BADGE_TONES: Record<BadgeTone, string> = {
  green: 'bg-emerald-50 text-emerald-700',
  blue: 'bg-primary-soft text-primary',
  amber: 'bg-amber-50 text-amber-800',
  red: 'bg-red-50 text-red-700',
  gray: 'bg-stone-100 text-text-muted',
};
