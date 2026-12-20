import type { AuthProvider } from '@/features/auth/types';
import type { Item } from '@/features/closet/types';
import type { Weather } from '@/features/home/types';
import type { Outfit } from '@/features/outfit/types';
import type { UserSettings } from '@/features/profile/types';

import { mockImages } from './images';

/** モックのアイテム（Figma Make のサンプルデータ）。 */
export const mockItems: Item[] = [
  {
    id: 'knit',
    name: 'ニットプルオーバー',
    category: 'トップス',
    color: 'アイボリー',
    material: 'ウール・ナイロン',
    season: '秋・冬',
    brand: '—',
    image: mockImages.knit,
    detailImages: [
      { source: mockImages.knitDetail },
      { source: mockImages.knit },
      { source: mockImages.knitDetail, zoom: { scale: 1.55, originX: 0.5, originY: 0.26 } },
      { source: mockImages.knitDetail, zoom: { scale: 1.5, originX: 0.55, originY: 0.8 } },
    ],
  },
  { id: 'shirt', name: 'ブルーシャツ', category: 'トップス', color: 'ライトブルー', material: 'コットン', season: '春・秋', brand: '—', image: mockImages.shirt },
  { id: 'cardigan', name: 'ネイビーカーディガン', category: 'トップス', color: 'ネイビー', material: 'コットン', season: '春・秋', brand: '—', image: mockImages.cardigan },
  { id: 'coat', name: 'テーラードコート', category: 'アウター', color: 'ベージュ', material: 'ウール', season: '秋・冬', brand: '—', image: mockImages.coat },
  { id: 'denim', name: 'ストレートデニム', category: 'ボトムス', color: 'ブルー', material: 'デニム', season: '通年', brand: '—', image: mockImages.denim },
  { id: 'pants', name: 'ワイドパンツ', category: 'ボトムス', color: 'ホワイト', material: 'コットン', season: '春・夏', brand: '—', image: mockImages.pants },
  { id: 'skirt', name: 'フレアスカート', category: 'ボトムス', color: 'ブラック', material: 'ポリエステル', season: '通年', brand: '—', image: mockImages.skirt },
  { id: 'shoes', name: 'ローカットスニーカー', category: 'シューズ', color: 'ホワイト', material: '—', season: '—', brand: '—', image: mockImages.shoes },
  { id: 'bag', name: 'トートバッグ', category: '小物', color: 'ブラック', material: '—', season: '—', brand: '—', image: mockImages.bag },
];

/** モックのコーディネート提案。 */
export const mockOutfits: Outfit[] = [
  {
    id: 'casual',
    image: mockImages.outfit,
    thumbnail: mockImages.recKnit,
    description: '今日の天気と気温に合わせた、シンプルで上品なカジュアルコーデです。',
    tags: ['シンプル', 'きれいめ', 'カジュアル'],
  },
  {
    id: 'jacket',
    image: mockImages.recJacket,
    thumbnail: mockImages.recJacket,
    description: 'ネイビーのジャケットを主役に。きちんと感があり、通勤にもおすすめです。',
    tags: ['きれいめ', 'ジャケット'],
  },
  {
    id: 'stripe',
    image: mockImages.recStripe,
    thumbnail: mockImages.recStripe,
    description: 'ボーダーを取り入れた軽やかな組み合わせ。休日のお出かけにぴったりです。',
    tags: ['カジュアル', '休日'],
  },
];

export const mockWeather: Weather = {
  area: '東京',
  highCelsius: 18,
  lowCelsius: 8,
  condition: '晴れ',
  advice: '今日は\n軽めのアウターで\n快適に過ごせます',
};

export const mockSettings: UserSettings = {
  region: '東京都',
  temperatureTendency: '普通',
  lifestyle: 'デスクワーク中心',
  stylePreference: 'シンプル',
};

export const mockLinkedProviders: AuthProvider[] = ['Google', 'LINE', 'Amazon'];

/** マイワードローブに表示するカテゴリの代表画像。 */
export const mockWardrobeThumbnails = {
  トップス: mockImages.knit,
  ボトムス: mockImages.denim,
  アウター: mockImages.coat,
} as const;
