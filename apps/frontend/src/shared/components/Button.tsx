/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import type { ButtonHTMLAttributes } from 'react';

import { useOnline } from '../hooks/useOnline';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  label: string;
  variant?: 'default' | 'primary' | 'danger';
  icon?: IconName;
  /** 右端に「>」を表示する */
  chevron?: boolean;
  size?: 'md' | 'lg';
  /**
   * 送信中。
   * 押せないようにし、読み上げにも伝える（#33）
   */
  busy?: boolean;
  /**
   * サーバーに送るボタン。
   * オフラインのあいだは押せないようにする（#41）
   */
  submit?: boolean;
};

/**
 * 角丸の大きいボタンのコンポーネントです（スマホの PillButton）。
 * primary は紺のグラデーションです。
 *
 * @param props - 文言・種類・アイコン・大きさ・処理中か・無効か など
 * @returns 描画する要素
 */
export function Button({
  label,
  variant = 'default',
  icon,
  chevron,
  size = 'md',
  busy,
  submit,
  disabled,
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  const online = useOnline();
  const unavailable = Boolean(disabled || busy || (submit && !online));
  return (
    <button
      type={type}
      disabled={unavailable}
      aria-busy={busy || undefined}
      className={cx(
        'flex w-full items-center justify-center gap-2 rounded-full border px-3 font-extrabold shadow-card',
        'transition-opacity active:opacity-80 disabled:cursor-not-allowed disabled:opacity-50',
        size === 'lg' ? 'min-h-[54px] text-xl' : 'min-h-[46px] text-md',
        variant === 'primary'
          ? 'border-primary-gradient-end bg-linear-to-b from-primary-gradient-start to-primary-gradient-end text-text-on-primary'
          : cx('border-border-control bg-surface-bright', variant === 'danger' ? 'text-danger' : 'text-text'),
        className,
      )}
      {...rest}
    >
      {icon && (
        <Icon name={icon} fill={icon === 'sparkle' && variant === 'primary' ? 'currentColor' : undefined} size={22} />
      )}
      <span>{label}</span>
      {chevron && <Icon name="right" size={18} />}
    </button>
  );
}
