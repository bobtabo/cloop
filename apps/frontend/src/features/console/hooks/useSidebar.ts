/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useState } from 'react';

/** サイドバーの開閉の状態と操作。 */
export type SidebarState = {
  /** 折りたたんでいれば true */
  collapsed: boolean;
  /** 折りたたむ・広げるを切り替えます。 */
  toggle: () => void;
  /** 広げます。 */
  expand: () => void;
};

/**
 * サイドバーの開閉の状態を持ちます（画面を移っても、管理サイトの枠の中で保ちます）。
 *
 * @returns サイドバーの開閉の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useSidebar(): SidebarState {
  const [collapsed, setCollapsed] = useState(false);
  return {
    collapsed,
    toggle: () => setCollapsed((current) => !current),
    expand: () => setCollapsed(false),
  };
}
