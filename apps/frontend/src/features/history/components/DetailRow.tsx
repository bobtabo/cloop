/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

/**
 * 項目名と値の 1 行（定義リストの dt・dd）のコンポーネントです。
 *
 * @param props - 項目名・値
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-text-muted">{label}</dt>
      <dd className="whitespace-pre-wrap">{value}</dd>
    </>
  );
}
