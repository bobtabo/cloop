/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export const TOAST_DURATION_MS = 2800;

type ToastContextValue = {
  showToast: (message: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * 操作の結果を、画面の下に短いあいだ出すコンポーネントです（#41）。
 * アプリのルートに置きます。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /**
   * 通知を出し、決まった時間で消します。
   *
   * @param next - 通知の文言
   */
  const showToast = useCallback((next: string) => {
    clearTimeout(timer.current);
    setMessage(next);
    timer.current = setTimeout(() => setMessage(null), TOAST_DURATION_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* 読み上げに伝えるため、表示の前から領域を置いておく */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-[100px] z-50 flex justify-center"
      >
        {message && (
          <p className="max-w-app rounded-[14px] bg-toast px-[17px] py-[11px] text-sm text-text-on-primary shadow-card">
            {message}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  );
}

/**
 * 短い通知を出す関数を返します。
 * ToastProvider の中で使います。
 *
 * @returns 通知を出す関数
 * @throws Error ToastProvider の外で使ったとき
 */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast は ToastProvider の中で使う');
  return context;
}
