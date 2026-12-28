/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * クラス名をつなぎます。
 * 偽の値は除きます。
 *
 * @param names - クラス名
 * @returns つないだクラス名
 */
export function cx(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(' ');
}
