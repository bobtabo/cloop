/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Item } from '@/features/closet/types';

import { mockImages } from './images';

/** モックのアイテム（Figma Make のサンプルデータ）。 */
export const mockItems: Item[] = [
  {
    id: 'knit',
    name: 'ニットプルオーバー',
    category: 'tops',
    color: 'white',
    material: 'ウール・ナイロン',
    brand: '—',
    image: mockImages.knit,
    detailImages: [
      { source: mockImages.knitDetail },
      { source: mockImages.knit },
      { source: mockImages.knitDetail, zoom: { scale: 1.55, originX: 0.5, originY: 0.26 } },
      { source: mockImages.knitDetail, zoom: { scale: 1.5, originX: 0.55, originY: 0.8 } },
    ],
  },
  {
    id: 'shirt',
    name: 'ブルーシャツ',
    category: 'tops',
    color: 'blue',
    material: 'コットン',
    brand: '—',
    image: mockImages.shirt,
  },
  {
    id: 'cardigan',
    name: 'ネイビーカーディガン',
    category: 'tops',
    color: 'navy',
    material: 'コットン',
    brand: '—',
    image: mockImages.cardigan,
  },
  {
    id: 'coat',
    name: 'テーラードコート',
    category: 'outer',
    color: 'beige',
    material: 'ウール',
    brand: '—',
    image: mockImages.coat,
  },
  {
    id: 'denim',
    name: 'ストレートデニム',
    category: 'bottoms',
    color: 'blue',
    material: 'デニム',
    brand: '—',
    image: mockImages.denim,
  },
  {
    id: 'pants',
    name: 'ワイドパンツ',
    category: 'bottoms',
    color: 'white',
    material: 'コットン',
    brand: '—',
    image: mockImages.pants,
  },
  {
    id: 'skirt',
    name: 'フレアスカート',
    category: 'bottoms',
    color: 'black',
    material: 'ポリエステル',
    brand: '—',
    image: mockImages.skirt,
  },
  {
    id: 'shoes',
    name: 'ローカットスニーカー',
    category: 'shoes',
    color: 'white',
    material: '—',
    brand: '—',
    image: mockImages.shoes,
  },
  {
    id: 'bag',
    name: 'トートバッグ',
    category: 'accessories',
    color: 'black',
    material: '—',
    brand: '—',
    image: mockImages.bag,
  },
];

/** マイワードローブに表示するカテゴリの代表画像。 */
export const mockWardrobeThumbnails = {
  tops: mockImages.knit,
  bottoms: mockImages.denim,
  outer: mockImages.coat,
} as const;
