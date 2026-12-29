/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { UserRound } from 'lucide-react';

/**
 * 管理者のアバターのコンポーネントです。
 * アバター画像が無ければ、人の形のアイコンを出します。
 *
 * @param props - 一辺の大きさ（px）・アバター画像の URL
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function Avatar({ size, url }: { size: number; url: string | null }) {
  if (url !== null) {
    return (
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className="shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"
    >
      <UserRound style={{ width: size * 0.55, height: size * 0.55 }} strokeWidth={2} />
    </span>
  );
}
