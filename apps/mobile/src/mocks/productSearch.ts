/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 外部サービス（楽天市場・Yahoo!ショッピング）の商品検索のモック。
 * 本来はアイテム名・カテゴリ・カラーをキーワードに各サービスの商品検索 API を呼ぶ（#5 §3・#37）。
 * ここでは UI の確認用に、アイテムごとに決まった商品を返す。商品名・ブランドは架空のもの。
 */
import type { Item, ItemInput, ProductInfo } from '@/features/closet/types';

export const productServices: ProductInfo['service'][] = ['rakuten', 'yahoo'];

export type ProductSearchResult = {
  /** 取得した商品情報から作ったアイテム情報 */
  input: ItemInput;
  /** 商品情報（取得日は検索時に付ける） */
  product: Omit<ProductInfo, 'fetchedAt'>;
};

/** モックの検索にかける時間（ミリ秒） */
const SEARCH_DURATION = 1500;

const products: Record<string, ProductSearchResult> = {
  knit: {
    input: {
      name: 'ケーブル編みクルーネックニット',
      category: 'tops',
      color: 'white',
      material: 'ウール 70%・ナイロン 30%',
      brand: 'LOOPWEAR',
    },
    product: {
      service: 'rakuten',
      price: 7990,
      shopName: 'ループウェア公式ショップ',
      url: 'https://example.com/products/knit',
    },
  },
  shirt: {
    input: {
      name: 'オックスフォード ボタンダウンシャツ',
      category: 'tops',
      color: 'blue',
      material: 'コットン 100%',
      brand: 'Daily Basic',
    },
    product: {
      service: 'yahoo',
      price: 4980,
      shopName: 'デイリーベーシック',
      url: 'https://example.com/products/shirt',
    },
  },
  coat: {
    input: {
      name: 'ウールブレンド テーラードコート',
      category: 'outer',
      color: 'beige',
      material: 'ウール 60%・ポリエステル 40%',
      brand: 'ATELIER NORD',
    },
    product: {
      service: 'rakuten',
      price: 19800,
      shopName: 'アトリエノール',
      url: 'https://example.com/products/coat',
    },
  },
  denim: {
    input: {
      name: 'ストレートデニムパンツ',
      category: 'bottoms',
      color: 'blue',
      material: 'コットン 98%・ポリウレタン 2%',
      brand: 'Daily Basic',
    },
    product: {
      service: 'yahoo',
      price: 6490,
      shopName: 'デイリーベーシック',
      url: 'https://example.com/products/denim',
    },
  },
  shoes: {
    input: {
      name: 'レザーローカットスニーカー',
      category: 'shoes',
      color: 'white',
      material: '合成皮革',
      brand: 'STEP LAB',
    },
    product: { service: 'rakuten', price: 8800, shopName: 'ステップラボ', url: 'https://example.com/products/shoes' },
  },
};

/**
 * 商品を検索します（モック）。
 *
 * @param item - アイテム
 * @returns 商品。見つからなければ null（モックでは上記以外のアイテム）
 */
export function searchProduct(item: Item): Promise<ProductSearchResult | null> {
  return new Promise((resolve) => setTimeout(() => resolve(products[item.id] ?? null), SEARCH_DURATION));
}
