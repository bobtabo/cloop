import type { ReactNode } from 'react';

import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

type PanelProps = {
  title?: string;
  icon?: IconName;
  children: ReactNode;
  className?: string;
};

/** 角丸・影付きのカード。見出し（アイコン付き）を任意で表示する。 */
export function Panel({ title, icon, children, className }: PanelProps) {
  return (
    <section
      className={cx('mb-2.5 rounded-lg border border-border-soft bg-surface px-3 py-1.5 shadow-card', className)}
    >
      {title && (
        <div className="flex min-h-[37px] items-center gap-2">
          {icon && <Icon name={icon} />}
          <h2 className="text-xl font-extrabold">{title}</h2>
        </div>
      )}
      {children}
    </section>
  );
}
