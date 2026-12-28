/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type CodeOf, defineEnum } from './define';

/**
 * 活動地域（都道府県）。
 * 並び順は全国地方公共団体コードの順。
 * latitude・longitude は気象の取得に使う代表地点（都道府県庁の所在地）の緯度・経度（#35）。
 */
export const Region = defineEnum([
  { code: 'hokkaido', label: '北海道', latitude: 43.0642, longitude: 141.3469 },
  { code: 'aomori', label: '青森県', latitude: 40.8244, longitude: 140.74 },
  { code: 'iwate', label: '岩手県', latitude: 39.7036, longitude: 141.1527 },
  { code: 'miyagi', label: '宮城県', latitude: 38.2689, longitude: 140.8721 },
  { code: 'akita', label: '秋田県', latitude: 39.7186, longitude: 140.1024 },
  { code: 'yamagata', label: '山形県', latitude: 38.2404, longitude: 140.3633 },
  { code: 'fukushima', label: '福島県', latitude: 37.7503, longitude: 140.4676 },
  { code: 'ibaraki', label: '茨城県', latitude: 36.3418, longitude: 140.4468 },
  { code: 'tochigi', label: '栃木県', latitude: 36.5657, longitude: 139.8836 },
  { code: 'gunma', label: '群馬県', latitude: 36.3907, longitude: 139.0604 },
  { code: 'saitama', label: '埼玉県', latitude: 35.857, longitude: 139.6489 },
  { code: 'chiba', label: '千葉県', latitude: 35.6047, longitude: 140.1233 },
  { code: 'tokyo', label: '東京都', latitude: 35.6895, longitude: 139.6917 },
  { code: 'kanagawa', label: '神奈川県', latitude: 35.4478, longitude: 139.6425 },
  { code: 'niigata', label: '新潟県', latitude: 37.9026, longitude: 139.0236 },
  { code: 'toyama', label: '富山県', latitude: 36.6953, longitude: 137.2113 },
  { code: 'ishikawa', label: '石川県', latitude: 36.5947, longitude: 136.6256 },
  { code: 'fukui', label: '福井県', latitude: 36.0652, longitude: 136.2216 },
  { code: 'yamanashi', label: '山梨県', latitude: 35.6642, longitude: 138.5684 },
  { code: 'nagano', label: '長野県', latitude: 36.6513, longitude: 138.181 },
  { code: 'gifu', label: '岐阜県', latitude: 35.3912, longitude: 136.7223 },
  { code: 'shizuoka', label: '静岡県', latitude: 34.9769, longitude: 138.3831 },
  { code: 'aichi', label: '愛知県', latitude: 35.1802, longitude: 136.9066 },
  { code: 'mie', label: '三重県', latitude: 34.7303, longitude: 136.5086 },
  { code: 'shiga', label: '滋賀県', latitude: 35.0045, longitude: 135.8686 },
  { code: 'kyoto', label: '京都府', latitude: 35.0214, longitude: 135.7556 },
  { code: 'osaka', label: '大阪府', latitude: 34.6863, longitude: 135.52 },
  { code: 'hyogo', label: '兵庫県', latitude: 34.6913, longitude: 135.183 },
  { code: 'nara', label: '奈良県', latitude: 34.6851, longitude: 135.8329 },
  { code: 'wakayama', label: '和歌山県', latitude: 34.226, longitude: 135.1675 },
  { code: 'tottori', label: '鳥取県', latitude: 35.5036, longitude: 134.2383 },
  { code: 'shimane', label: '島根県', latitude: 35.4723, longitude: 133.0505 },
  { code: 'okayama', label: '岡山県', latitude: 34.6618, longitude: 133.9344 },
  { code: 'hiroshima', label: '広島県', latitude: 34.3966, longitude: 132.4596 },
  { code: 'yamaguchi', label: '山口県', latitude: 34.1859, longitude: 131.4714 },
  { code: 'tokushima', label: '徳島県', latitude: 34.0658, longitude: 134.5593 },
  { code: 'kagawa', label: '香川県', latitude: 34.3401, longitude: 134.0434 },
  { code: 'ehime', label: '愛媛県', latitude: 33.8417, longitude: 132.7661 },
  { code: 'kochi', label: '高知県', latitude: 33.5597, longitude: 133.5311 },
  { code: 'fukuoka', label: '福岡県', latitude: 33.6064, longitude: 130.4181 },
  { code: 'saga', label: '佐賀県', latitude: 33.2494, longitude: 130.2988 },
  { code: 'nagasaki', label: '長崎県', latitude: 32.7448, longitude: 129.8737 },
  { code: 'kumamoto', label: '熊本県', latitude: 32.7898, longitude: 130.7417 },
  { code: 'oita', label: '大分県', latitude: 33.2382, longitude: 131.6126 },
  { code: 'miyazaki', label: '宮崎県', latitude: 31.9111, longitude: 131.4239 },
  { code: 'kagoshima', label: '鹿児島県', latitude: 31.5602, longitude: 130.5581 },
  { code: 'okinawa', label: '沖縄県', latitude: 26.2124, longitude: 127.6809 },
]);
export type Region = CodeOf<typeof Region>;
