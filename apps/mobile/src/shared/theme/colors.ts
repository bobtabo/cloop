/**
 * 色のデザイントークン。
 * Figma Make のスタイルから抽出し、画面ごとに微妙に異なる値は近い値に寄せている。
 * デザインシステム（#42）で確定するまでの暫定値。
 */
export const colors = {
  // 文字
  text: '#0b1e42',
  textMuted: '#4d5460',
  textOnPrimary: '#ffffff',
  danger: '#a91526',

  // 背景・面
  background: '#fbf7f1',
  surface: '#fcf9f5',
  surfaceBright: '#fffdfa',
  surfaceMuted: '#edf0f2',
  inputBackground: '#ffffff',
  photoBackground: '#f3ede6',
  wardrobeTile: '#f5efe8',

  // 線
  border: '#e4ded7',
  borderSoft: '#ede9e4',
  borderControl: '#b4c0cc',

  // ブランド
  primary: '#0b345a',
  primaryGradientStart: '#0e416a',
  primaryGradientEnd: '#08254b',
  primarySoft: '#e0edf7',
  primarySoftBorder: '#b9d3ea',

  // 補助の面（アイテム登録の「画像を選択」）
  greenSoft: '#e9f3e6',
  greenSoftBorder: '#c6dfbd',
  green: '#2f6b3a',

  // 暖色の面（天気の補足・ショートカット・空状態）
  warmStart: '#faf3e9',
  warmEnd: '#f8eedf',
  warmBorder: '#eee5d9',
  tag: '#faedd7',

  // 状態
  badge: '#ebedf0',
  connectedText: '#17601c',
  connectedBackground: '#e5f3d3',
  unread: '#e8316b',
  favorite: '#d34163',
  dotInactive: '#a2a5aa',

  // アクセント
  sun: '#ffb300',
  sunStroke: '#ffac02',
  sparkle: '#ffd041',
  hero: '#35535d',
  sky: '#dfecf9',
  waveBack: '#d6e9f8',
  waveFront: '#bfdcf4',

  // 天気・評価（着用履歴）
  cloud: '#7d8a99',
  rain: '#1f6fb5',
  snow: '#5a9fd4',
  feelingGood: '#2e8540',
  feelingBad: '#a91526',
  star: '#f2a91e',
  starEmpty: '#d6d9de',

  // カレンダー
  sunday: '#c62f2f',
  saturday: '#1f5fb8',
  calendarOutside: '#a2a5aa',

  // 季節（着用実績の分析）
  seasonSpring: '#f6b4c1',
  seasonSummer: '#79c3ee',
  seasonAutumn: '#f5c142',
  seasonWinter: '#b3a3ea',

  // グラフ
  barTrack: '#e6ebf0',

  // カメラ（撮影画面）
  cameraBackground: '#1b1d21',
  cameraBar: '#2a2d33',
  cameraGuide: '#ffffff',

  // オーバーレイ
  toast: '#10294b',
  backdrop: 'rgba(8, 24, 49, 0.5)',
  shadow: '#17263d',
} as const;

export type ColorName = keyof typeof colors;
