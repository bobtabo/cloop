/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

/**
 * 属性の 1 行です。
 * 未設定なら「未設定」と出します。
 *
 * @param props - 見出し・値
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ItemAttribute({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <>
      <dt className="text-text-muted">{label}</dt>
      <dd className={value ? undefined : 'text-text-muted'}>{value || '未設定'}</dd>
    </>
  );
}
