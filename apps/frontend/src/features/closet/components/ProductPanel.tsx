/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ExternalService, toJstDate } from '@cloop/shared';

import { Panel } from '@/shared/components';

import type { ItemProduct } from '../types';

type ProductPanelProps = {
  product: ItemProduct;
  /** ほかの操作の途中なら true（解除を押せなくする）。 */
  disabled?: boolean;
  onUnlink: () => void;
};

/**
 * アイテムに紐付けた商品情報のコンポーネントです（#41）。
 * 取得元のサービス（出典）と取得日を出します。
 * 販売終了の商品も、取得したときの情報と取得日を出し続けます。
 *
 * @param props - 商品情報・連携を解除する処理
 * @returns 描画する要素
 */
export function ProductPanel({ product, disabled, onUnlink }: ProductPanelProps) {
  const service = ExternalService.label(product.service);
  // 外部から受け取った URL のため、http・https のときだけリンクにする
  const safeUrl = /^https?:\/\//i.test(product.url) ? product.url : null;
  return (
    <Panel title="商品情報" icon="link">
      <div className="flex flex-col gap-1.5 pb-2 text-md">
        <p className="font-bold">{product.product_name}</p>
        {product.price !== null && product.price !== undefined && (
          <p>{product.price.toLocaleString('ja-JP')} 円（取得時点）</p>
        )}
        {product.shop_name && <p className="text-text-muted">{product.shop_name}</p>}
        <p className="text-sm text-text-muted">
          出典：{service}（{toJstDate(new Date(product.fetched_at))} 取得）
        </p>
        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${service}の商品ページを開く`}
            className="flex min-h-[44px] items-center font-bold text-primary underline"
          >
            商品ページを開く
          </a>
        )}
        <button
          type="button"
          disabled={disabled}
          onClick={onUnlink}
          className="min-h-[44px] self-start text-sm font-bold text-danger underline disabled:opacity-50"
        >
          商品情報の連携を解除
        </button>
      </div>
    </Panel>
  );
}
