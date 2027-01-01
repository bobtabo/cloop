/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** 状態を表す色。 */
export type BadgeTone = 'green' | 'blue' | 'amber' | 'red' | 'gray';

/** 色ごとの見た目（状態のバッジに使う）。 */
export const BADGE_TONES: Record<BadgeTone, string> = {
  green: 'bg-emerald-50 text-emerald-700',
  blue: 'bg-primary-soft text-primary',
  amber: 'bg-amber-50 text-amber-800',
  red: 'bg-red-50 text-red-700',
  gray: 'bg-stone-100 text-text-muted',
};

/** 色ごとの、はっきりした見た目（絞り込みで選んだ状態に使い、選んでいることが分かるようにする）。 */
export const SOLID_TONES: Record<BadgeTone, string> = {
  green: 'bg-emerald-600 text-white',
  blue: 'bg-primary text-white',
  amber: 'bg-amber-500 text-white',
  red: 'bg-red-600 text-white',
  gray: 'bg-stone-500 text-white',
};
