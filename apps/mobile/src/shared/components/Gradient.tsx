/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useId } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

type GradientStop = {
  offset: number;
  color: string;
  opacity?: number;
};

type GradientProps = {
  stops: GradientStop[];
  /**
   * グラデーションの向き（0〜1 の座標）。
   * 既定は左上から右下
   */
  from?: { x: number; y: number };
  to?: { x: number; y: number };
  style?: StyleProp<ViewStyle>;
};

/**
 * 背景のグラデーションのコンポーネントです。
 * 親要素いっぱいに敷きます（親に overflow: 'hidden' と角丸を指定します）。
 * CSS の linear-gradient を react-native-svg で再現します。
 *
 * @param props - 色の位置・始点・終点
 * @returns 描画する要素
 */
export function Gradient({ stops, from = { x: 0, y: 0 }, to = { x: 1, y: 1 }, style }: GradientProps) {
  const id = useId();
  return (
    <Svg style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1={from.x} y1={from.y} x2={to.x} y2={to.y}>
          {stops.map((stop, index) => (
            <Stop key={index} offset={stop.offset} stopColor={stop.color} stopOpacity={stop.opacity ?? 1} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
