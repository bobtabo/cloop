/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 選んでいるメニューの左端に出す線のコンポーネントです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ActiveBar() {
  return <span aria-hidden="true" className="absolute inset-y-0 left-0 w-2 rounded-l-xl bg-primary" />;
}
