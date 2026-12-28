/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import type { ApiError } from '@cloop/api';

import { ConfirmDialog } from '@/shared/components';

import { SaveError } from './SaveError';

type DeleteWearRecordDialogProps = {
  open: boolean;
  busy: boolean;
  /** 削除の失敗 */
  error: ApiError | null;
  onReload: () => void;
  onClose: () => void;
  onConfirm: () => void;
};

/**
 * 着用履歴の削除の確認のコンポーネントです。
 *
 * @param props - 開いているか・処理中か・削除の失敗・再読み込み・閉じる・削除する処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function DeleteWearRecordDialog({
  open,
  busy,
  error,
  onReload,
  onClose,
  onConfirm,
}: DeleteWearRecordDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      title="着用履歴を削除"
      message={
        <>
          この着用履歴と評価を削除します。元に戻せません。
          {error && <SaveError error={error} onReload={onReload} />}
        </>
      }
      confirmLabel="削除する"
      variant="danger"
      icon="trash"
      busy={busy}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
