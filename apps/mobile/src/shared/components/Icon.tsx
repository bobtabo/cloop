/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors } from '@/shared/theme';

/**
 * Figma Make のアイコン（24×24 の線画）を react-native-svg で再現したもの。
 * 線の色は color、塗りが必要なアイコン（選択中のタブ等）は fill で指定する。
 */
const glyphs = {
  home: () => <Path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  closet: () => (
    <Path d="M9 6a3 3 0 1 1 4 2.8c-.7.3-1 .8-1 1.7v1L2 17.6a1.4 1.4 0 0 0 .7 2.6h18.6a1.4 1.4 0 0 0 .7-2.6l-10-6.1" />
  ),
  history: () => (
    <>
      <Rect x={3} y={5} width={18} height={16} rx={2} />
      <Path d="M7 3v4m10-4v4M3 10h18m-13 4h.01m4 0h.01m4 0h.01m-8 3h.01m4 0h.01m4 0h.01" />
    </>
  ),
  profile: () => (
    <>
      <Circle cx={12} cy={7} r={4} />
      <Path d="M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2z" />
    </>
  ),
  bell: () => <Path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0" />,
  sun: (color: ColorValue) => (
    <>
      <Circle cx={12} cy={12} r={4.5} fill={color} />
      <Path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
    </>
  ),
  arrow: () => <Path d="M4 12h15m-6-6 6 6-6 6" />,
  right: () => <Path d="m9 5 7 7-7 7" />,
  back: () => <Path d="m15 4-8 8 8 8" />,
  plus: () => <Path d="M12 4v16M4 12h16" />,
  search: () => (
    <>
      <Circle cx={10.5} cy={10.5} r={6.5} />
      <Path d="m16 16 5 5" />
    </>
  ),
  more: (color: ColorValue) => (
    <>
      <Circle cx={4} cy={12} r={1.4} fill={color} />
      <Circle cx={12} cy={12} r={1.4} fill={color} />
      <Circle cx={20} cy={12} r={1.4} fill={color} />
    </>
  ),
  heart: () => <Path d="M12 21 4 13a5.2 5.2 0 0 1 8-6.6 5.2 5.2 0 0 1 8 6.6z" />,
  edit: () => <Path d="m4 16-1 5 5-1L20 8a2.8 2.8 0 0 0-4-4zm10-10 4 4" />,
  bot: () => (
    <>
      <Rect x={4} y={7} width={16} height={13} rx={4} />
      <Path d="M12 7V3m-7 9H2v4h2m16-4h2v4h-2m-10 0q2 2 4 0m-5-4h.01m6 0h.01" />
      <Circle cx={12} cy={3} r={1} />
    </>
  ),
  like: () => (
    <Path d="M7 20H4a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3m0 10h11a2 2 0 0 0 2-1.6l1.3-6a2 2 0 0 0-2-2.4H15l.6-4a2 2 0 0 0-3.8-1.2L7 11z" />
  ),
  refresh: () => <Path d="M21 4v5h-5M3 20v-5h5M4 9a8.5 8.5 0 0 1 14-4l3 4M3 15l3 4a8.5 8.5 0 0 0 14-4" />,
  external: () => <Path d="M14 4h6v6m0-6-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  link: () => <Path d="m9 15 6-6m-7 3-3 3a3 3 0 0 0 4 4l3-3m0-8 3-3a3 3 0 1 1 4 4l-3 3" />,
  settings: () => (
    <>
      <Circle cx={12} cy={12} r={3} />
      <Path d="M10 3h4l.6 2.6 2 .9 2.3-1.3 2 3.5-1.8 1.9v2.8l1.8 1.9-2 3.5-2.3-1.3-2 .9L14 21h-4l-.6-2.6-2-.9-2.3 1.3-2-3.5 1.8-1.9v-2.8L3.1 8.7l2-3.5 2.3 1.3 2-.9z" />
    </>
  ),
  pin: () => (
    <>
      <Path d="M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 0 1 14 0Z" />
      <Circle cx={12} cy={9} r={2.5} />
    </>
  ),
  temperature: () => (
    <>
      <Path d="M9 14V5a3 3 0 1 1 6 0v9a5 5 0 1 1-6 0zm3 0V8" />
      <Circle cx={12} cy={18} r={1.5} />
    </>
  ),
  shirt: () => <Path d="m8 4-5 3-2 4 5 3 1-2v8h10v-8l1 2 5-3-2-4-5-3a4 4 0 0 1-8 0z" />,
  sparkle: (color: ColorValue) => (
    <Path
      fill={color}
      stroke="none"
      d="M12 2c1.1 6.6 3.4 8.9 10 10-6.6 1.1-8.9 3.4-10 10-1.1-6.6-3.4-8.9-10-10 6.6-1.1 8.9-3.4 10-10ZM4 1l.7 2.3L7 4l-2.3.7L4 7l-.7-2.3L1 4l2.3-.7Z"
    />
  ),
  logout: () => <Path d="M11 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6m-2-8h12m-5-5 5 5-5 5" />,
  trash: () => <Path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7" />,
  close: () => <Path d="m5 5 14 14M19 5 5 19" />,
  down: () => <Path d="m5 9 7 7 7-7" />,
  lock: () => (
    <>
      <Rect x={5} y={11} width={14} height={10} rx={2} />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3m-4 4v2" />
    </>
  ),
  filter: () => <Path d="M3 4h18l-7 8.5V19l-4 2v-8.5z" />,
  calendar: () => (
    <>
      <Rect x={3} y={5} width={18} height={16} rx={2} />
      <Path d="M7 3v4m10-4v4M3 10h18" />
      <Rect x={7} y={13} width={3} height={3} rx={0.5} />
    </>
  ),
  cloud: () => <Path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5a4.2 4.2 0 0 1-.5 8.5z" />,
  rain: () => (
    <>
      <Path d="M3 12a9 9 0 0 1 18 0zm9 0v7a2 2 0 0 1-4 0" />
    </>
  ),
  snow: () => <Path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5m-5 15L12 17l2.5 2.5" />,
  smile: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M8 14q4 4 8 0M9 9.5h.01M15 9.5h.01" />
    </>
  ),
  neutral: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M8.5 15h7M9 9.5h.01M15 9.5h.01" />
    </>
  ),
  frown: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M8 16q4-4 8 0M9 9.5h.01M15 9.5h.01" />
    </>
  ),
  star: () => <Path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1-4.5-4.3 6.1-.8z" />,
  check: () => <Path d="m4 12.5 5 5L20 6.5" />,
  camera: () => (
    <>
      <Path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <Circle cx={12} cy={13.5} r={3.5} />
    </>
  ),
  image: () => (
    <>
      <Rect x={3} y={4} width={18} height={16} rx={2} />
      <Circle cx={8.5} cy={9.5} r={1.5} />
      <Path d="m3 17 5-5 4 4 3-3 6 6" />
    </>
  ),
  flash: () => <Path d="M13 2 6 13h5l-1 9 7-11h-5z" />,
  flashOff: () => <Path d="M13 2 6 13h5l-1 9 3.5-5.5M15.5 13H18l-2.8 4.3M3 3l18 18" />,
  flipCamera: () => (
    <>
      <Path d="M20 12a8 8 0 0 1-14 5.3M4 12A8 8 0 0 1 18 6.7" />
      <Path d="M18 3v4h-4M6 21v-4h4" />
      <Circle cx={12} cy={12} r={2.5} />
    </>
  ),
} satisfies Record<string, (color: ColorValue) => ReactNode>;

export type IconName = keyof typeof glyphs;

type IconProps = {
  name: IconName;
  size?: number;
  color?: ColorValue;
  /**
   * 図形の塗り。
   * 未指定なら塗りなし
   */
  fill?: ColorValue;
  strokeWidth?: number;
  /** 180 度回転（評価の「好みではない」等） */
  flipped?: boolean;
};

/**
 * SVG のアイコンのコンポーネントです。
 *
 * @param props - アイコンの名前・大きさ・色・塗り・線の太さ・左右の反転
 * @returns 描画する要素
 */
export function Icon({ name, size = 24, color = colors.text, fill = 'none', strokeWidth = 1.8, flipped }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={flipped ? { transform: [{ rotate: '180deg' }] } : undefined}
      accessible={false}
    >
      {glyphs[name](color)}
    </Svg>
  );
}
