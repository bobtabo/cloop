/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Photo, PillButton, Screen } from '@/shared/components';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import { useSelectItems } from '../hooks/useSelectItems';
import { CheckMark } from './CheckMark';
import { RegistrationHeader } from './RegistrationHeader';
import { RequirePhoto } from './RequirePhoto';
import { StepHeading } from './StepHeading';

/**
 * 登録対象の選択画面のコンポーネントです。検出されたアイテムから、登録するものを選びます。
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
        {select.detections.map((item) => {
          const checked = select.isSelected(item.id);
          return (
            <Pressable
              key={item.id}
              onPress={() => select.toggle(item.id)}
              accessibilityRole="checkbox"
              accessibilityLabel={item.label}
              accessibilityState={{ checked }}
              style={({ pressed }) => [styles.row, checked && styles.rowChecked, pressed && styles.pressed]}
            >
              <CheckMark checked={checked} />
              <Photo source={item.image} style={styles.photo} />
              <AppText size="lg" weight="bold" style={styles.label}>
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <AppText size="sm" weight="bold" style={styles.count}>
        検出数：{select.detections.length}件
      </AppText>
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
