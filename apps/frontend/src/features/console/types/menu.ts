/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffRole } from '@cloop/shared';
import type { LucideIcon } from 'lucide-react';

/** サイドバーの子のメニュー（1 つの画面）。 */
export type MenuLeaf = {
  /** 画面のパス（先頭の / を除いたもの） */
  slug: string;
  /** メニューの名前（画面の見出しにも使う） */
  label: string;
};

/** サイドバーの親のメニュー。 */
export type MenuGroup = {
  /** 親のメニューの ID */
  id: string;
  /** メニューの名前 */
  label: string;
  /** アイコン */
  icon: LucideIcon;
  /** 使える権限（この権限以上のアカウントにだけ出す） */
  role: StaffRole;
  /** 子のメニュー */
  children: readonly MenuLeaf[];
  /** 子が 1 つでも、親を開いて子を出すか（これから子が増えるメニュー） */
  submenu?: boolean;
};
