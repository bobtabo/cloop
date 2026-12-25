import type { AuthProvider } from '@/features/auth/types';
import type { Item } from '@/features/closet/types';
import type { HourlyForecast, Weather } from '@/features/home/types';
import type { UserSettings } from '@/features/mypage/types';
import type { DetectedItem, RegistrationPhoto } from '@/features/registration/types';

import { mockImages } from './images';

/** モックのアイテム（Figma Make のサンプルデータ）。 */
export const mockItems: Item[] = [
  {
    id: 'knit',
    name: 'ニットプルオーバー',
    category: 'トップス',
    color: 'アイボリー',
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
    category: 'トップス',
    color: 'ライトブルー',
    material: 'コットン',
    brand: '—',
    image: mockImages.shirt,
  },
  {
    id: 'cardigan',
    name: 'ネイビーカーディガン',
    category: 'トップス',
    color: 'ネイビー',
    material: 'コットン',
    brand: '—',
    image: mockImages.cardigan,
  },
  {
    id: 'coat',
    name: 'テーラードコート',
    category: 'アウター',
    color: 'ベージュ',
    material: 'ウール',
    brand: '—',
    image: mockImages.coat,
  },
  {
    id: 'denim',
    name: 'ストレートデニム',
    category: 'ボトムス',
    color: 'ブルー',
    material: 'デニム',
    brand: '—',
    image: mockImages.denim,
  },
  {
    id: 'pants',
    name: 'ワイドパンツ',
    category: 'ボトムス',
    color: 'ホワイト',
    material: 'コットン',
    brand: '—',
    image: mockImages.pants,
  },
  {
    id: 'skirt',
    name: 'フレアスカート',
    category: 'ボトムス',
    color: 'ブラック',
    material: 'ポリエステル',
    brand: '—',
    image: mockImages.skirt,
  },
  {
    id: 'shoes',
    name: 'ローカットスニーカー',
    category: 'シューズ',
    color: 'ホワイト',
    material: '—',
    brand: '—',
    image: mockImages.shoes,
  },
  {
    id: 'bag',
    name: 'トートバッグ',
    category: '小物',
    color: 'ブラック',
    material: '—',
    brand: '—',
    image: mockImages.bag,
  },
];

export const mockWeather: Weather = {
  area: '東京',
  highCelsius: 18,
  lowCelsius: 8,
  condition: '晴れ',
  advice: '今日は\n軽めのアウターで\n快適に過ごせます',
};

/** 今日の時間帯ごとの天気（最高・最低気温は mockWeather に合わせる） */
export const mockHourlyForecast: HourlyForecast[] = [
  { label: '朝', hour: 7, celsius: 8, condition: '晴れ', precipitation: 0 },
  { label: '昼', hour: 13, celsius: 18, condition: '晴れ', precipitation: 0 },
  { label: '夕方', hour: 17, celsius: 14, condition: 'くもり', precipitation: 10 },
  { label: '夜', hour: 21, celsius: 10, condition: 'くもり', precipitation: 20 },
];

export const mockSettings: UserSettings = {
  region: '東京都',
  temperatureTendency: '普通',
  lifestyle: 'デスクワーク中心',
};

export const mockLinkedProviders: AuthProvider[] = ['Google', 'LINE', 'Amazon'];

/** マイワードローブに表示するカテゴリの代表画像。 */
export const mockWardrobeThumbnails = {
  トップス: mockImages.knit,
  ボトムス: mockImages.denim,
  アウター: mockImages.coat,
} as const;

/** アイテム登録の AI 解析で検出されるアイテム（モック）。 */
const detected = {
  knit: {
    id: 'knit',
    label: 'ニット・セーター',
    name: 'クルーネックニット',
    category: 'トップス',
    color: 'アイボリー',
    image: mockImages.knit,
  },
  denim: {
    id: 'denim',
    label: 'パンツ',
    name: 'ストレートデニム',
    category: 'ボトムス',
    color: 'ブルー',
    image: mockImages.denim,
  },
  coat: {
    id: 'coat',
    label: 'コート',
    name: 'チェスターコート',
    category: 'アウター',
    color: 'ネイビー',
    image: mockImages.coat,
  },
  shoes: {
    id: 'shoes',
    label: 'スニーカー',
    name: 'レザースニーカー',
    category: 'シューズ',
    color: 'ホワイト',
    image: mockImages.shoes,
  },
  bag: {
    id: 'bag',
    label: 'バッグ',
    name: 'レザートートバッグ',
    category: '小物',
    color: 'ブラック',
    image: mockImages.bag,
  },
  shirt: {
    id: 'shirt',
    label: 'シャツ',
    name: 'オックスフォードシャツ',
    category: 'トップス',
    color: 'ブルー',
    image: mockImages.shirt,
  },
  cardigan: {
    id: 'cardigan',
    label: 'カーディガン',
    name: 'コットンカーディガン',
    category: 'トップス',
    color: 'ネイビー',
    image: mockImages.cardigan,
  },
  skirt: {
    id: 'skirt',
    label: 'スカート',
    name: 'フレアスカート',
    category: 'ボトムス',
    color: 'ブラック',
    image: mockImages.skirt,
  },
} satisfies Record<string, DetectedItem>;

/** カメラで撮影した画像（モック。撮影すると常にこの画像になる）。 */
export const mockCameraPhoto: RegistrationPhoto = {
  id: 'camera',
  image: mockImages.outfit,
  alt: '撮影したコーディネート',
  detections: [detected.knit, detected.denim, detected.coat, detected.shoes, detected.bag],
};

/** アルバムの画像（モック）。 */
export const mockAlbumPhotos: RegistrationPhoto[] = [
  { id: 'album-knit', image: mockImages.knit, alt: 'ニット', detections: [detected.knit] },
  { id: 'album-shirt', image: mockImages.shirt, alt: 'シャツ', detections: [detected.shirt] },
  { id: 'album-denim', image: mockImages.denim, alt: 'デニム', detections: [detected.denim] },
  { id: 'album-shoes', image: mockImages.shoes, alt: 'スニーカー', detections: [detected.shoes] },
  { id: 'album-coat', image: mockImages.coat, alt: 'コート', detections: [detected.coat] },
  { id: 'album-bag', image: mockImages.bag, alt: 'バッグ', detections: [detected.bag] },
  { id: 'album-outfit', image: mockImages.outfit, alt: 'コーディネート', detections: mockCameraPhoto.detections },
  { id: 'album-cardigan', image: mockImages.cardigan, alt: 'カーディガン', detections: [detected.cardigan] },
  { id: 'album-skirt', image: mockImages.skirt, alt: 'スカート', detections: [detected.skirt] },
];
