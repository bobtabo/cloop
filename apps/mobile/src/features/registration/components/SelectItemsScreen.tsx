/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Photo, PillButton, Screen } from '@/shared/components';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import { useMemo } from 'react';

import { useSelectItems } from '../hooks/useSelectItems';
import { MAX_REGISTER_ITEMS } from '../types';
import { CheckMark } from './CheckMark';
import { RegistrationHeader } from './RegistrationHeader';
import { RequirePhoto } from './RequirePhoto';
import { StepHeading } from './StepHeading';

/**
 * 登録対象の選択画面のコンポーネントです。
 * 検出されたアイテムから、登録するものを選びます。
 *
 * @returns 描画する要素
 */
export function SelectItemsScreen() {
  return (
    <RequirePhoto>
      <SelectItemsContent />
    </RequirePhoto>
  );
}

/**
 * 登録対象の選択画面の中身のコンポーネントです。
 *
 * @returns 描画する要素
 */
function SelectItemsContent() {
  const select = useSelectItems();

  return (
    <Screen edges={['top', 'bottom']}>
      <RegistrationHeader onBack={select.back} />
      <StepHeading title="登録対象を選択" description={'検出されたアイテムから\n登録するものを選んでください。'} />
      <View style={styles.list}>
        {select.items.map((item) => (
          <DetectedRow key={item.index} item={item} onPress={() => select.toggle(item.index)} />
        ))}
      </View>
      <AppText size="sm" weight="bold" style={styles.count}>
        検出数：{select.items.length}件（選択：{select.selectedCount}件）
      </AppText>
      {select.overLimit && (
        <AppText size="xs" color={colors.textMuted} style={styles.count}>
          一度に登録できるのは {MAX_REGISTER_ITEMS} 件までです。残りは、登録したあとに続けて登録してください。
        </AppText>
      )}
      <PillButton
        label="選択したアイテムで進む"
        variant="primary"
        size="lg"
        disabled={!select.canProceed}
        onPress={select.proceed}
      />
    </Screen>
  );
}

type DetectedRowProps = {
  item: ReturnType<typeof useSelectItems>['items'][number];
  onPress: () => void;
};

/**
 * 検出アイテムの 1 件のコンポーネントです。
 *
 * @param props - 検出アイテム・押したときの処理
 * @returns 描画する要素
 */
function DetectedRow({ item, onPress }: DetectedRowProps) {
  // 描き直しのたびに同じ画像を読み直さないよう、URI が同じなら同じ source を渡す
  const source = useMemo(() => (item.image ? { uri: item.image } : undefined), [item.image]);
  return (
    <Pressable
      onPress={onPress}
      disabled={item.disabled}
      accessibilityRole="checkbox"
      accessibilityLabel={`${item.name}（${item.category}）`}
      accessibilityState={{ checked: item.selected, disabled: item.disabled }}
      style={({ pressed }) => [
        styles.row,
        item.selected && styles.rowChecked,
        item.disabled && styles.rowDisabled,
        pressed && styles.pressed,
      ]}
    >
      <CheckMark checked={item.selected} />
      <Photo source={source} style={styles.photo} />
      <View style={styles.label}>
        <AppText size="lg" weight="bold">
          {item.name}
        </AppText>
        <AppText size="sm" color={colors.textMuted}>
          {item.category}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surfaceBright,
    ...shadow.card,
  },
  rowChecked: {
    borderColor: colors.primarySoftBorder,
  },
  rowDisabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
  photo: {
    width: 56,
    height: 52,
    borderRadius: radius.sm,
  },
  label: {
    flex: 1,
  },
  count: {
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
});
