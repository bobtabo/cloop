/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category, Color } from '@cloop/shared';
import { useMemo } from 'react';
import { Redirect } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText, Icon, Photo, PillButton, Screen } from '@/shared/components';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import type { ItemDetail } from '@/features/closet';

import { useComplete } from '../hooks/useComplete';
import { RegistrationHeader } from './RegistrationHeader';
import { StepHeading } from './StepHeading';

/**
 * 登録完了画面のコンポーネントです。
 * 登録したアイテムを一覧で表示します。
 *
 * @returns 描画する要素
 */
export function CompleteScreen() {
  const complete = useComplete();

  // 登録していない状態で開かれた場合（URL で直接開いた等）は、登録方法の選択に戻す
  if (complete.registered.length === 0) return <Redirect href="/items/new" />;

  return (
    <Screen edges={['top', 'bottom']}>
      <RegistrationHeader onBack={complete.close} />
      <StepHeading title="登録完了" />
      <CompleteMark />
      <AppText size="xl" weight="extrabold" align="center" style={styles.message}>
        {`${complete.registered.length}件のアイテムを\n登録しました！`}
      </AppText>
      <View style={styles.list}>
        {complete.registered.map((item) => (
          <RegisteredRow key={item.id} item={item} />
        ))}
      </View>
      <View style={styles.actions}>
        <PillButton label="続けて登録する" variant="primary" size="lg" onPress={complete.registerMore} />
        <PillButton label="クローゼット一覧へ" size="lg" onPress={complete.close} />
      </View>
    </Screen>
  );
}

/**
 * 完了を表すチェックマーク（装飾）のコンポーネントです。
 *
 * @returns 描画する要素
 */
function CompleteMark() {
  return (
    <View style={styles.mark} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg
        width={140}
        height={80}
        viewBox="0 0 140 80"
        fill="none"
        stroke={colors.primary}
        strokeWidth={3}
        strokeLinecap="round"
      >
        <Path d="M26 22l12 6M22 40h13M26 58l12-6M114 22l-12 6M118 40h-13M114 58l-12-6" />
      </Svg>
      <View style={styles.markCircle}>
        <Icon name="check" size={36} color={colors.textOnPrimary} strokeWidth={3} />
      </View>
    </View>
  );
}

/**
 * 登録したアイテムの 1 件のコンポーネントです。
 *
 * @param props - 登録したアイテム
 * @returns 描画する要素
 */
function RegisteredRow({ item }: { item: ItemDetail }) {
  const url = item.images[0]?.url;
  const source = useMemo(() => (url ? { uri: url } : undefined), [url]);
  const category = Category.is(item.category) ? Category.label(item.category) : item.category;
  const color = item.color && Color.is(item.color) ? Color.label(item.color) : (item.color ?? '');
  const detail = [category, color].filter(Boolean).join(' / ');
  return (
    <View style={styles.row} accessible accessibilityLabel={[item.name, category, color].filter(Boolean).join('、')}>
      <Photo source={source} style={styles.photo} />
      <View style={styles.text}>
        <AppText size="lg" weight="extrabold">
          {item.name}
        </AppText>
        <AppText size="sm" color={colors.textMuted}>
          {detail}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 80,
  },
  markCircle: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  message: {
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surfaceBright,
    ...shadow.card,
  },
  photo: {
    width: 64,
    height: 56,
    borderRadius: radius.sm,
  },
  text: {
    flex: 1,
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.xl,
  },
});
