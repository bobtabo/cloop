/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useEffect, useRef, useState, type RefObject } from 'react';

/** アカウントのメニューの開閉の状態と操作。 */
export type AccountMenuState = {
  /** 開いていれば true */
  open: boolean;
  /** 開く・閉じるを切り替えます。 */
  toggle: () => void;
  /** 閉じます。 */
  close: () => void;
  /** メニュー（ボタンと中身）を囲む要素 */
  containerRef: RefObject<HTMLDivElement | null>;
};

/**
 * アカウントのメニューの開閉の状態を持ちます。
 * 外を押したとき・Esc キーを押したときは閉じます。
 *
 * @returns アカウントのメニューの開閉の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useAccountMenu(): AccountMenuState {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    /**
     * メニューの外を押したら閉じます。
     *
     * @param event - 押したときのイベント
     */
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    /**
     * Esc キーで閉じます。
     *
     * @param event - キーのイベント
     */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return {
    open,
    toggle: () => setOpen((current) => !current),
    close: () => setOpen(false),
    containerRef,
  };
}
