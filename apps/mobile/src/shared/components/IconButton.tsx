/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius } from '@/shared/theme';

import { Icon, type IconName } from './Icon';

type IconButtonProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** 選択中（お気に入り・評価等）の表示 */
  selected?: boolean;
  /** 未読バッジを表示する */
  badge?: boolean;
  size?: number;
  color?: string;
  fill?: string;
  flipped?: boolean;
};

/**
 * アイコンだけのボタンのコンポーネントです。
 * タップ領域は 44×44 を確保します。
 *
 * @param props - アイコン・読み上げの文言・押したときの処理・選択中か・バッジ・大きさ など
 * @returns 描画する要素
 */
export function IconButton({
  icon,
  label,
  onPress,
  selected,
  badge,
  size = 26,
  color,
  fill,
  flipped,
}: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      hitSlop={4}
      style={({ pressed }) => [styles.button, (selected || pressed) && styles.selected]}
    >
      <Icon name={icon} size={size} color={color} fill={fill} flipped={flipped} />
      {badge && <View style={styles.badge} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: colors.primarySoft,
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.unread,
    borderWidth: 2,
    borderColor: colors.background,
  },
});
