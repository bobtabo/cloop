/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';

type PageHeaderProps = {
  /** 親のメニューの名前（子が 1 つのメニューは無し） */
  group?: string;
  /** 画面の名前 */
  title: string;
  /** 画面の説明 */
  description?: string;
  /** 見出しの右に置く操作 */
  actions?: ReactNode;
};

/**
 * 画面の見出しのコンポーネントです。
 *
 * @param props - 親のメニュー・画面の名前・説明・操作
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function PageHeader({ group, title, description, actions }: PageHeaderProps) {
  return (
    <header>
      {group && <p className="text-base font-medium text-text-muted">{group}</p>}
      <div className="mt-3 flex items-end justify-between gap-6">
        <h1 className="text-[44px] leading-none font-bold tracking-wide">{title}</h1>
        {actions && <div className="flex shrink-0 gap-3">{actions}</div>}
      </div>
      {description && <p className="mt-8 text-lg text-text-muted">{description}</p>}
    </header>
  );
}
