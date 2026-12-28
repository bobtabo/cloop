/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius } from '@/shared/theme';

type DotsProps = {
  total: number;
  active: number;
  onSelect: (index: number) => void;
  /** 読み上げ用（例: 「コーディネート」「アイテム画像」） */
  label: string;
};

/**
 * ページ送りの点のコンポーネントです。
 * 各点のタップ領域は 44×44 です。
 *
 * @param props - 全体の数・いまの位置・選んだときの処理・読み上げの文言
 * @returns 描画する要素
 */
export function Dots({ total, active, onSelect, label }: DotsProps) {
  return (
    <View style={styles.row} accessibilityLabel={label}>
      {Array.from({ length: total }, (_, index) => (
        <Pressable
          key={index}
          onPress={() => onSelect(index)}
          accessibilityRole="button"
          accessibilityLabel={`${label} ${index + 1}枚目`}
          accessibilityState={{ selected: index === active }}
          style={styles.hit}
        >
          <View style={[styles.dot, index === active && styles.active]} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  hit: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.dotInactive,
  },
  active: {
    backgroundColor: colors.text,
  },
});
