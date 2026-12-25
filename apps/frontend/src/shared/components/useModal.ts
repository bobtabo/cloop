import { useEffect, type RefObject } from 'react';

/**
 * dialog 要素を open に合わせてモーダルで開閉する。モーダルのあいだは、ほかの部分を操作できない。
 * jsdom など showModal の無い環境では open 属性だけを付ける。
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
