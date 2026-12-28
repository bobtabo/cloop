/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * ほかのサイト（ソーシャルログインの認可画面）へ移ります。
 * テストで差し替えられるよう、ここにまとめます。
 *
 * @param url - 移る先の URL
 */
export function navigateTo(url: string): void {
  window.location.assign(url);
}
