/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category, Color } from '@cloop/shared';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import {
  AppText,
  Dialog,
  fieldStyles,
  Icon,
  OptionList,
  Photo,
  PillButton,
  Screen,
  SelectField,
} from '@/shared/components';
import { colors, fontFamily, fontSize, radius, spacing } from '@/shared/theme';

import { useEditItems } from '../hooks/useEditItems';
import { type ItemColor } from '../types';
import { RegistrationHeader } from './RegistrationHeader';
import { RequirePhoto } from './RequirePhoto';
import { StepHeading } from './StepHeading';

/**
 * アイテム情報の確認・編集画面のコンポーネントです。選んだアイテムを 1 件ずつ確認・編集して登録します。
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
 * アイテム情報の確認・編集画面の中身のコンポーネントです。
 *
 * @returns 描画する要素
 */
function EditItemsContent() {
  const edit = useEditItems();
  const { current, draft, position } = edit;

  if (!current || !draft) {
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
          {current.label}（{position.current}/{position.total}）
        </AppText>
      </View>

      <View style={styles.imageRow}>
        <Photo source={current.image} alt={current.label} style={styles.photo} />
        <Pressable
          onPress={edit.changeImage}
          accessibilityRole="button"
          style={({ pressed }) => [styles.changeImage, pressed && styles.pressed]}
        >
          <Icon name="image" size={18} />
          <AppText size="sm" weight="bold">
            画像を変更
          </AppText>
        </Pressable>
      </View>

      <View style={styles.fields}>
        <View style={styles.field}>
          <AppText size="sm" weight="bold" color={colors.textMuted}>
            アイテム名
          </AppText>
          <TextInput
            value={draft.name}
            onChangeText={(value) => edit.setField('name', value)}
            maxLength={60}
            accessibilityLabel="アイテム名"
            placeholder="必須"
            placeholderTextColor={colors.textMuted}
            style={[fieldStyles.control, styles.input]}
          />
        </View>
        <SelectField
          label="カテゴリ"
          value={Category.label(draft.category)}
          onPress={() => edit.openDialog('category')}
        />
        <SelectField
          label="カラー"
          value={Color.label(draft.color)}
          leading={<Swatch color={draft.color} />}
          onPress={() => edit.openDialog('color')}
        />
      </View>

      <View style={styles.actions}>
        <PillButton
          label={edit.isFirst ? '前へ' : `前へ（${position.current - 1}/${position.total}）`}
          disabled={edit.isFirst}
          onPress={edit.prev}
          style={styles.prev}
        />
        {edit.isLast ? (
          <PillButton
            label="この内容で登録する"
            variant="primary"
            disabled={!edit.canProceed}
            onPress={edit.submit}
            style={styles.next}
          />
        ) : (
          <PillButton
            label={`次へ（${position.current + 1}/${position.total}）`}
            variant="primary"
            disabled={!edit.canProceed}
            onPress={edit.next}
            style={styles.next}
          />
        )}
      </View>

      <Dialog visible={edit.dialog === 'category'} title="カテゴリ" onClose={edit.closeDialog}>
        <OptionList
          options={edit.categories}
          labelOf={Category.label}
          selected={draft.category}
          onSelect={(value) => {
            edit.setField('category', value);
            edit.closeDialog();
          }}
        />
      </Dialog>
      <Dialog visible={edit.dialog === 'color'} title="カラー" onClose={edit.closeDialog}>
        <View style={styles.colors} accessibilityRole="radiogroup">
          {edit.colors.map((color) => {
            const selected = draft.color === color;
            return (
              <Pressable
                key={color}
                onPress={() => {
                  edit.setField('color', color);
                  edit.closeDialog();
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={[styles.colorOption, selected && styles.colorSelected]}
              >
                <Swatch color={color} />
                <AppText size="sm" weight={selected ? 'bold' : 'regular'}>
                  {Color.label(color)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Dialog>
    </Screen>
  );
}

/**
 * カラーの見本のコンポーネントです。
 *
 * @param props - カラー
 * @returns 描画する要素
 */
function Swatch({ color }: { color: ItemColor }) {
  return <View style={[styles.swatch, { backgroundColor: Color.get(color).swatch ?? colors.surfaceMuted }]} />;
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
  imageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    marginBottom: spacing.md,
  },
  photo: {
    width: 88,
    height: 80,
    borderRadius: radius.md,
  },
  changeImage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
  },
  pressed: {
    opacity: 0.8,
  },
  fields: {
    gap: spacing.md,
  },
  field: {
    gap: spacing.xs,
  },
  input: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.lg,
    color: colors.text,
  },
  swatch: {
    width: 18,
    height: 18,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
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
  colors: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  colorOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
  },
  colorSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
});
