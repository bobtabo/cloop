/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, screenPadding, spacing } from '@/shared/theme';

type ScreenProps = {
  children: ReactNode;
  /**
   * 画面全体をスクロールさせる。
   * 一覧（FlatList）を置く画面では false にする
   */
  scroll?: boolean;
  /**
   * Safe Area を考慮する辺。
   * タブ内の画面は下端をタブバーが扱うため top のみ。
   * タブの無い画面は bottom も指定する
   */
  edges?: Edge[];
  /** 画面の背面に敷く装飾（グラデーション等） */
  background?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
};

/**
 * 画面の土台のコンポーネントです。
 * 背景色・Safe Area・左右の余白をそろえます。
 *
 * @param props - 中身・スクロールするか・Safe Area の辺・背景
 * @returns 描画する要素
 */
export function Screen({ children, scroll = true, edges = ['top'], background, contentStyle }: ScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={edges}>
      {background}
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        // 一覧（FlatList）側で下端の余白を取るため、外側には付けない
        <View style={[styles.content, styles.noBottomPadding, styles.fill, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: screenPadding,
    paddingBottom: spacing.xl,
  },
  noBottomPadding: {
    paddingBottom: 0,
  },
  fill: {
    flex: 1,
  },
});
