/**
 * 外部サービス（楽天市場・Yahoo!ショッピング）の商品検索のモック。
 * 本来はアイテム名・カテゴリ・カラーをキーワードに各サービスの商品検索 API を呼ぶ（#5 §3・#37）。
 * ここでは UI の確認用に、アイテムごとに決まった商品を返す。商品名・ブランドは架空のもの。
 */
import type { Item, ItemInput } from '@/features/closet/types';

export const productServices = ['楽天市場', 'Yahoo!ショッピング'] as const;
export type ProductService = (typeof productServices)[number];

export type ProductSearchResult = {
  service: ProductService;
  /** 取得した商品情報から作ったアイテム情報 */
  input: ItemInput;
};

/** モックの検索にかける時間（ミリ秒） */
const SEARCH_DURATION = 1500;

const products: Record<string, ProductSearchResult> = {
  knit: {
    service: '楽天市場',
    input: { name: 'ケーブル編みクルーネックニット', category: 'トップス', color: 'アイボリー', material: 'ウール 70%・ナイロン 30%', season: '秋・冬', brand: 'LOOPWEAR' },
  },
  shirt: {
    service: 'Yahoo!ショッピング',
    input: { name: 'オックスフォード ボタンダウンシャツ', category: 'トップス', color: 'サックスブルー', material: 'コットン 100%', season: '春・秋', brand: 'Daily Basic' },
  },
  coat: {
    service: '楽天市場',
    input: { name: 'ウールブレンド テーラードコート', category: 'アウター', color: 'ベージュ', material: 'ウール 60%・ポリエステル 40%', season: '秋・冬', brand: 'ATELIER NORD' },
  },
  denim: {
    service: 'Yahoo!ショッピング',
    input: { name: 'ストレートデニムパンツ', category: 'ボトムス', color: 'ミッドブルー', material: 'コットン 98%・ポリウレタン 2%', season: '通年', brand: 'Daily Basic' },
  },
  shoes: {
    service: '楽天市場',
    input: { name: 'レザーローカットスニーカー', category: 'シューズ', color: 'ホワイト', material: '合成皮革', season: '通年', brand: 'STEP LAB' },
  },
};

/** 商品を検索する。見つからなければ null（モックでは上記以外のアイテム） */
export function searchProduct(item: Item): Promise<ProductSearchResult | null> {
  return new Promise((resolve) => setTimeout(() => resolve(products[item.id] ?? null), SEARCH_DURATION));
}
