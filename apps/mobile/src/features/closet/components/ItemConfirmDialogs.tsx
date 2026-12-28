/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Dialog, DialogMessage, PillButton } from '@/shared/components';

import type { ItemDetailModel } from '../hooks/useItemDetail';

/**
 * アイテムのメニューと、削除・商品情報の取得・連携の解除の確認のコンポーネントです。
 *
 * @param props - アイテム詳細の状態と操作
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ItemConfirmDialogs({ detail }: { detail: ItemDetailModel }) {
  return (
    <>
      <Dialog visible={detail.dialog === 'menu'} title="アイテムのメニュー" onClose={detail.closeDialog}>
        <PillButton label="アイテムを削除" icon="trash" variant="danger" onPress={detail.confirmRemove} />
      </Dialog>
      <Dialog
        visible={detail.dialog === 'confirmRemove'}
        title="アイテムを削除"
        onClose={detail.closeDialog}
        submit={{
          label: '削除する',
          onPress: detail.remove,
          variant: 'danger',
          network: true,
          busy: detail.busy === 'remove',
        }}
      >
        <DialogMessage>このアイテムを削除します。着用履歴からは、削除後も参照できます。</DialogMessage>
      </Dialog>
      <Dialog
        visible={detail.dialog === 'confirmProduct'}
        title="商品情報を取得"
        onClose={detail.closeDialog}
        submit={{ label: '取得して上書きする', onPress: detail.fetchProduct, network: true }}
      >
        <DialogMessage>
          見つかった商品の情報で、アイテム名・カテゴリー・カラー・ブランドなどを上書きします。画像・購入価格・購入日は変わりません。
        </DialogMessage>
      </Dialog>
      <Dialog
        visible={detail.dialog === 'confirmUnlink'}
        title="商品情報の連携の解除"
        onClose={detail.closeDialog}
        submit={{ label: '解除する', onPress: detail.unlinkProduct, variant: 'danger', network: true }}
      >
        <DialogMessage>商品情報の連携を解除します。上書きしたアイテム情報は元に戻りません。</DialogMessage>
      </Dialog>
    </>
  );
}
