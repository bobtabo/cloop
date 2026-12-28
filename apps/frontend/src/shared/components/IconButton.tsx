/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import type { ButtonHTMLAttributes } from 'react';

import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  icon: IconName;
  /** 読み上げ用のラベル（アイコンだけのボタンのため必須、#41） */
  label: string;
  /** 選択中（お気に入り・評価等）の表示 */
  selected?: boolean;
  /** 未読の印を表示する */
  badge?: boolean;
  size?: number;
  fill?: string;
  flipped?: boolean;
};

/**
 * アイコンだけのボタンのコンポーネントです。
 * 押せる範囲は 44×44 を確保します。
 *
 * @param props - アイコン・読み上げの文言・選択中か・バッジ・大きさ など
 * @returns 描画する要素
 */
export function IconButton({
  icon,
  label,
  selected,
  badge,
  size = 26,
  fill,
  flipped,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      aria-pressed={selected}
      className={cx(
        'relative flex size-11 shrink-0 items-center justify-center rounded-full',
        'active:bg-primary-soft disabled:opacity-50',
        selected && 'bg-primary-soft',
        className,
      )}
      {...rest}
    >
      <Icon name={icon} size={size} fill={fill} flipped={flipped} />
      {badge && (
        <span className="absolute top-2 right-[7px] size-2 rounded-full border-2 border-background bg-unread" />
      )}
    </button>
  );
}
