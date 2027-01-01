/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// 管理サイトの画面で共通に使う見た目（ホーム・利用申請の画面に合わせる）

/** ボタンの共通の見た目。 */
const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 py-2 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50';

/** 主な操作のボタン。 */
export const BUTTON_PRIMARY = `${BUTTON_BASE} bg-primary text-white hover:bg-primary/90`;

/** ほかの操作のボタン。 */
export const BUTTON_SECONDARY = `${BUTTON_BASE} border border-border-control bg-surface hover:bg-primary-soft`;

/** 取り消しにくい操作（停止・拒否など）のボタン。 */
export const BUTTON_DANGER = `${BUTTON_BASE} border border-red-200 bg-surface text-red-700 hover:bg-red-50`;

/** 白い面（カード・表）。 */
export const PANEL = 'rounded-2xl border border-border bg-surface shadow-soft';

/** 表。 */
export const TABLE = `w-full border-collapse overflow-hidden text-left text-base ${PANEL}`;

/** 表の見出しの行。 */
export const TABLE_HEAD = 'border-b border-border bg-primary-soft text-sm text-primary';

/** 表の見出しのセル。 */
export const TH = 'px-6 py-3.5 font-bold whitespace-nowrap';

/** 表のセル。 */
export const TD = 'px-6 py-4';

/** 表の行。 */
export const TR = 'border-b border-border last:border-b-0';

/** 入力欄。 */
export const INPUT =
  'w-full rounded-lg border border-border-control bg-surface px-4 py-2 text-base shadow-control placeholder:text-text-muted/70';

/** 入力欄の名前。 */
export const LABEL = 'mb-2 block text-sm font-medium text-text-muted';
