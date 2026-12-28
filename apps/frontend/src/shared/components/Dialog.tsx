/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useId, useRef, type ReactNode } from 'react';

import { Button } from './Button';
import type { IconName } from './Icon';
import { IconButton } from './IconButton';
import { useModal } from './useModal';

type DialogProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children?: ReactNode;
  /** 指定すると下部に実行ボタンを表示する */
  submit?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'danger';
    icon?: IconName;
    disabled?: boolean;
    busy?: boolean;
    /**
     * サーバーへ送る操作か（既定は true、オフラインのあいだは押せない）。
     * 画面の中だけの操作なら false にする
     */
    network?: boolean;
  };
};

/**
 * 画面中央のダイアログのコンポーネントです（スマホの Dialog）。
 * HTML の dialog 要素をモーダルで開き、フォーカスをダイアログの中に閉じ込めます。
 * 背景のクリック・Esc キー・「閉じる」で閉じます。
 *
 * @param props - 開いているか・見出し・閉じるときの処理・中身・送信の操作
 * @returns 描画する要素
 */
export function Dialog({ open, title, onClose, children, submit }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useModal(ref, open);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Esc キーでは閉じる状態を親に任せる（open と表示を食い違わせない）
      onCancel={(event) => {
        // 重ねて開いた別のダイアログ（ポータルで出したものも React の上では子になる）の Esc では閉じない
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      // 背景のクリックで閉じる、中身は内側の要素で包むため、dialog 要素そのものへのクリックは背景だけになる
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100%-24px)] max-w-[380px] rounded-xl border border-border bg-background p-0 text-text shadow-overlay backdrop:bg-backdrop"
    >
      {open && (
        <div className="p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <h2 id={titleId} className="text-xl font-extrabold">
              {title}
            </h2>
            <IconButton icon="close" label="閉じる" onClick={onClose} />
          </div>
          {children}
          {submit && (
            <Button
              label={submit.label}
              onClick={submit.onClick}
              variant={submit.variant ?? 'primary'}
              icon={submit.icon}
              disabled={submit.disabled}
              busy={submit.busy}
              submit={submit.network !== false}
              className="mt-3"
            />
          )}
        </div>
      )}
    </dialog>
  );
}

/**
 * ダイアログ内の説明文のコンポーネントです。
 *
 * @param props - 説明文
 * @returns 描画する要素
 */
export function DialogMessage({ children }: { children: ReactNode }) {
  return <p className="my-1.5 text-md leading-[25px]">{children}</p>;
}

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  /** 削除・退会など取り消せない操作は danger にする */
  variant?: 'primary' | 'danger';
  /** 実行ボタンのアイコン（削除なら trash） */
  icon?: IconName;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

/**
 * 取り消せない操作（削除・連携の解除・ログアウト・退会など）の確認のダイアログのコンポーネントです（#41）。
 *
 * @param props - 開いているか・見出し・説明・確定の文言・種類・処理中か・確定と閉じるときの処理
 * @returns 描画する要素
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  variant = 'danger',
  icon,
  busy,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onClose}
      submit={{ label: confirmLabel, onClick: onConfirm, variant, icon, busy }}
    >
      <DialogMessage>{message}</DialogMessage>
    </Dialog>
  );
}
