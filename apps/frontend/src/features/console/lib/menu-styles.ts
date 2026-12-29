/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** サイドバーの行（ホーム・親のメニュー）の見た目。 */
export const MENU_ROW =
  'relative flex h-[60px] w-full items-center gap-4 rounded-xl text-xl font-medium transition-colors hover:bg-primary-soft/60';

/** 選んでいる行の見た目。 */
export const MENU_ROW_ACTIVE = 'bg-primary-soft hover:bg-primary-soft';

/**
 * サイドバーの行の並べ方を返します。
 *
 * @param collapsed - サイドバーを折りたたんでいるか
 * @returns 並べ方のクラス
 * @author satoshi.nagashiba@gmail.com
 */
export function menuRowLayout(collapsed: boolean): string {
  return collapsed ? 'justify-center px-0' : 'pr-3 pl-[26px]';
}
