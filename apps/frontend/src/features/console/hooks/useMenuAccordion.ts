/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { groupIdForPath } from '../lib/menu';

/** サイドバーの親のメニューの開閉の状態と操作。 */
export type MenuAccordionState = {
  /** いまの画面のパス */
  pathname: string;
  /** いまの画面を持つ親のメニューの ID（なければ null） */
  activeGroupId: string | null;
  /** 開いている親のメニューの ID（なければ null） */
  openGroupId: string | null;
  /**
   * 親のメニューを押したときの処理です。
   * 開いていれば閉じ、閉じていれば開きます（ほかの親のメニューは閉じます）。
   */
  select: (groupId: string) => void;
};

/**
 * サイドバーの親のメニューを、1 つだけ開くアコーディオンにします。
 * 最初は、いまの画面を持つ親のメニューを開きます。
 *
 * @param collapsed - サイドバーを折りたたんでいるか
 * @param expand - サイドバーを広げる処理
 * @returns 親のメニューの開閉の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useMenuAccordion(collapsed: boolean, expand: () => void): MenuAccordionState {
  const pathname = usePathname();
  const activeGroupId = groupIdForPath(pathname);
  const [openGroupId, setOpenGroupId] = useState<string | null>(activeGroupId);
  return {
    pathname,
    activeGroupId,
    // 折りたたんでいるあいだは、子のメニューを出さない
    openGroupId: collapsed ? null : openGroupId,
    select: (groupId) => {
      // 折りたたんでいるときは、広げてから、その親のメニューを開く
      if (collapsed) {
        expand();
        setOpenGroupId(groupId);
        return;
      }
      setOpenGroupId((current) => (current === groupId ? null : groupId));
    },
  };
}
