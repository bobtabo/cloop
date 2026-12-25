import { cx } from '../lib/cx';

type SpinnerProps = {
  size?: 'sm' | 'lg';
  /** 読み上げる内容。省略すると読み上げから外す（近くに文字で状態を出しているとき） */
  label?: string;
  className?: string;
};

/** 回転する読み込みの印。 */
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
