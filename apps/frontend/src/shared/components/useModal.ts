/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useEffect, type RefObject } from 'react';

/**
 * dialog 要素を、open に合わせてモーダルで開閉します。
 * モーダルのあいだは、ほかの部分を操作できません。
 * jsdom など showModal の無い環境では、open 属性だけを付けます。
 *
 * @param ref - dialog 要素
 * @param open - 開くか
 */
export function useModal(ref: RefObject<HTMLDialogElement | null>, open: boolean): void {
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [ref, open]);
}
