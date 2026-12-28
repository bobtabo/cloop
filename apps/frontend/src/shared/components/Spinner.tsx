/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { cx } from '../lib/cx';

type SpinnerProps = {
  size?: 'sm' | 'lg';
  /**
   * 読み上げる内容。
   * 省略すると読み上げから外す（近くに文字で状態を出しているとき）
   */
  label?: string;
  className?: string;
};

/**
 * 回転する読み込みの印のコンポーネントです。
 *
 * @param props - 大きさ・読み上げの文言
 * @returns 描画する要素
 */
export function Spinner({ size = 'lg', label, className }: SpinnerProps) {
  return (
    <span
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx(
        'inline-block animate-spin rounded-full border-primary-soft border-t-primary',
        size === 'lg' ? 'size-9 border-4' : 'size-5 border-[3px]',
        className,
      )}
    />
  );
}
