/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type ReactNode, useId } from 'react';

/**
 * 見出し付きの入力欄の枠です。
 *
 * @param props - 見出し・入力欄（見出しと結び付ける id を受け取る）
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function LabeledField({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      {children(id)}
    </div>
  );
}
