'use client';

import { useRef } from 'react';

import { Spinner } from './Spinner';
import { useModal } from './useModal';

type LoadingOverlayProps = {
  open: boolean;
  /** 処理中の内容（例: 商品情報を検索中…） */
  message: string;
  /** 補足（例: 検索先） */
  description?: string;
};

/** 同期の処理中の表示（#41）。画面全体を覆い、終わるまで操作できないようにする（Esc キーでも閉じない）。 */
export function LoadingOverlay({ open, message, description }: LoadingOverlayProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useModal(ref, open);
  return (
    <dialog
      ref={ref}
      aria-label={description ? `${message} ${description}` : message}
      onCancel={(event) => event.preventDefault()}
      className="m-auto min-w-[220px] rounded-xl border border-border bg-background px-4 py-6 text-text shadow-overlay backdrop:bg-backdrop"
    >
      {open && (
        <div role="status" className="flex flex-col items-center gap-2">
          <Spinner />
          <p className="text-center text-md font-bold">{message}</p>
          {description && <p className="text-center text-xs text-text-muted">{description}</p>}
        </div>
      )}
    </dialog>
  );
}
