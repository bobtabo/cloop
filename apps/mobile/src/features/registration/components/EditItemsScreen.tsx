/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { ItemFields } from '@/features/closet';
import { AppText, Icon, LoadingOverlay, Photo, PillButton, Screen } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useEditItems } from '../hooks/useEditItems';
import { RegistrationHeader } from './RegistrationHeader';
import { RequirePhoto } from './RequirePhoto';
import { StepHeading } from './StepHeading';

/**
 * 情報の確認・編集の画面のコンポーネントです。
 *
 * @returns 描画する要素
 */
export function EditItemsScreen() {
  return (
    <RequirePhoto>
      <EditItemsContent />
    </RequirePhoto>
  );
}

/**
 * 情報の確認・編集の中身のコンポーネントです。
 * 選んだアイテムを 1 件ずつ確かめ、まとめて登録します。
 *
 * @returns 描画する要素
 */
function EditItemsContent() {
  const edit = useEditItems();
  const { form, position } = edit;
  const source = useMemo(() => (edit.image ? { uri: edit.image } : undefined), [edit.image]);

  if (!form) {
    return (
      <Screen edges={['top', 'bottom']}>
        <RegistrationHeader onBack={edit.back} />
        <AppText size="sm" align="center" style={styles.empty}>
          登録するアイテムが選ばれていません。
        </AppText>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <RegistrationHeader onBack={edit.back} />
      <StepHeading title="アイテム情報の確認・編集" />
      <View style={styles.progress}>
        <View style={styles.progressIcon}>
          <Icon name="check" size={14} color={colors.textOnPrimary} strokeWidth={3} />
        </View>
        <AppText size="lg" weight="extrabold">
          {form.name || 'アイテム'}（{position.current}/{position.total}）
        </AppText>
      </View>
      <Photo source={source} alt={form.name} style={styles.photo} />
      <ItemFields
        form={form}
        onChange={edit.setField}
        errorOf={edit.errorOf}
        othersOpen={edit.othersOpen}
        onToggleOthers={edit.toggleOthers}
        disabled={edit.registering}
      />
      {edit.registerError && (
        <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert" style={styles.error}>
          {edit.registerError.message}
        </AppText>
      )}
      <View style={styles.actions}>
        <PillButton
          label={edit.isFirst ? '前へ' : `前へ（${position.current - 1}/${position.total}）`}
          disabled={edit.isFirst || edit.registering}
          onPress={edit.prev}
          style={styles.prev}
        />
        {edit.isLast ? (
          <PillButton
            label="この内容で登録する"
            variant="primary"
            disabled={!edit.canProceed}
            busy={edit.registering}
            submit
            onPress={() => void edit.submit()}
            style={styles.next}
          />
        ) : (
          <PillButton
            label={`次へ（${position.current + 1}/${position.total}）`}
            variant="primary"
            disabled={!edit.canProceed || edit.registering}
            onPress={edit.next}
            style={styles.next}
          />
        )}
      </View>
      <LoadingOverlay visible={edit.registering} message="アイテムを登録中…" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: {
    paddingVertical: 25,
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: -spacing.sm,
    marginBottom: spacing.lg,
  },
  progressIcon: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  photo: {
    width: 88,
    height: 80,
    marginBottom: spacing.md,
    borderRadius: radius.md,
  },
  error: {
    marginTop: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  prev: {
    flex: 0.8,
  },
  next: {
    flex: 1.2,
  },
});
