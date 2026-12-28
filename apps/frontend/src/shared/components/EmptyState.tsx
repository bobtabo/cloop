/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';

import { Icon, type IconName } from './Icon';

type EmptyStateProps = {
  icon?: IconName;
  /** 例：アイテムを登録しましょう */
  title: string;
  description?: string;
  /** 登録への導線などのボタン */
  action?: ReactNode;
};

/**
 * 空の表示のコンポーネントです（#41）。
 * 何も無いことと、次にすることを案内します。
 *
 * @param props - アイコン・見出し・説明・次の操作
 * @returns 描画する要素
 */
export function EmptyState({ icon = 'closet', title, description, action }: EmptyStateProps) {
  return (
    <section className="my-4 flex flex-col items-center gap-3 rounded-lg border border-warm-border bg-linear-to-b from-warm-start to-warm-end px-4 py-8 text-center">
      <span className="text-primary">
        <Icon name={icon} size={40} strokeWidth={1.6} />
      </span>
      <h2 className="text-xl font-extrabold">{title}</h2>
      {description && <p className="text-sm text-text-muted">{description}</p>}
      {action && <div className="mt-1 w-full max-w-[280px]">{action}</div>}
    </section>
  );
}
