/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { ConfirmDialog } from '@/shared/components';

import type { ItemDetail } from '../hooks/useItemDetail';

/** 開いているダイアログ。 */
export type ItemDetailDialog = 'none' | 'edit' | 'remove' | 'product' | 'unlink';

type ItemConfirmDialogsProps = {
  /** 開いているダイアログ */
  dialog: ItemDetailDialog;
  detail: ItemDetail;
  onClose: () => void;
};

/**
 * 商品情報の取得・連携の解除・アイテムの削除の確認のコンポーネントです。
 *
 * @param props - 開いているダイアログ・アイテム詳細の状態と操作・閉じる処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ItemConfirmDialogs({ dialog, detail, onClose }: ItemConfirmDialogsProps) {
  return (
    <>
      <ConfirmDialog
        open={dialog === 'product'}
        title="商品情報を取得"
        message="見つかった商品の情報で、アイテム名・カテゴリー・カラー・ブランドなどを上書きします。画像・購入価格・購入日は変わりません。"
        confirmLabel="取得して上書きする"
        variant="primary"
        onConfirm={() => {
          onClose();
          void detail.fetchProduct();
        }}
        onClose={onClose}
      />
      <ConfirmDialog
        open={dialog === 'unlink'}
        title="商品情報の連携の解除"
        message="商品情報の連携を解除します。上書きしたアイテム情報は元に戻りません。"
        confirmLabel="解除する"
        busy={detail.busy === 'unlink'}
        onConfirm={() => void detail.unlinkProduct().then(onClose)}
        onClose={detail.busy === 'unlink' ? () => undefined : onClose}
      />
      <ConfirmDialog
        open={dialog === 'remove'}
        title="アイテムを削除"
        message="このアイテムを削除します。着用履歴からは、削除後も参照できます。"
        confirmLabel="削除する"
        busy={detail.busy === 'remove'}
        onConfirm={() => void detail.remove().then(onClose)}
        onClose={detail.busy === 'remove' ? () => undefined : onClose}
      />
    </>
  );
}
