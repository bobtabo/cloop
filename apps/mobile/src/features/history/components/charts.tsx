import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { colors, radius } from '@/shared/theme';

/** 割合の横棒（0〜1）。読み上げは親で行う。 */
export function RatioBar({ ratio, color = colors.primary }: { ratio: number; color?: string }) {
  return (
    <View style={styles.track} accessible={false}>
      <View style={[styles.bar, { width: `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

type DonutChartProps = {
  segments: { ratio: number; color: string }[];
  size?: number;
  thickness?: number;
};

/** ドーナツグラフ。割合の合計が 1 になるように渡す。読み上げは凡例で行う。 */
export function DonutChart({ segments, size = 140, thickness = 26 }: DonutChartProps) {
  const r = (size - thickness) / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.barTrack} strokeWidth={thickness} fill="none" />
        {segments.map((segment, index) => {
          const length = segment.ratio * circumference;
          const circle = (
            <Circle
              key={index}
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={segment.color}
              strokeWidth={thickness}
              fill="none"
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
              // 12 時の位置から時計回りに描く
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
          offset += length;
          return circle;
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 14,
    borderRadius: radius.full,
    backgroundColor: colors.barTrack,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: radius.full,
  },
});
