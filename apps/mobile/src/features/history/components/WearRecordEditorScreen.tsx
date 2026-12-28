/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describeApiError, fieldErrorMessageOf } from '@cloop/api';

import { Region } from '@cloop/shared';

import { useMemo } from 'react';

import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';

import { ItemPickerDialog, type PickedItem } from '@/features/closet';
import {
  AppText,
  Dialog,
  ErrorState,
  IconButton,
  OptionList,
  Photo,
  PillButton,
  Screen,
  ScreenHeader,
  SelectField,
} from '@/shared/components';
import { colors, fontFamily, fontSize, radius, spacing } from '@/shared/theme';

import { useWearRecordEditor } from '../hooks/useWearRecordEditor';
import { WORN_ON_ERROR } from '../types';
import { EditorField } from './EditorField';
import { EvaluationFields } from './EvaluationFields';
import { SceneField } from './SceneField';

/** 活動地域の選択肢。 */
const REGIONS = Region.codes as readonly Region[];

/**
 * 着用履歴の登録・着用情報の編集の画面のコンポーネントです（#3）。
 * 登録では評価も一緒に入力できます。
 *
 * @param props - 編集する着用履歴の ID（登録なら省略）
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function WearRecordEditorScreen({ id }: { id?: number }) {
  const editor = useWearRecordEditor(id);
  const { state, form } = editor;
  const title = editor.editing ? '着用情報の編集' : '着用履歴の登録';
  /**
   * 項目のエラーの文言を返します。
   *
   * @param field - 項目
   * @returns エラーの文言（なければ null）
   */
  const errorOf = (field: string) => {
    const error = editor.fieldErrors.find((value) => value.field === field);
    if (!error) return null;
    return field === 'worn_on' ? WORN_ON_ERROR : fieldErrorMessageOf(error.code);
  };

  if (state.type !== 'loaded') {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title={title} onBack={editor.back} />
        {state.type === 'loading' && (
          <ActivityIndicator color={colors.primary} accessibilityLabel="着用履歴を読み込み中" style={styles.status} />
        )}
        {state.type === 'notFound' && (
          <AppText size="sm" align="center" style={styles.status}>
            着用履歴が見つかりません。
          </AppText>
        )}
        {state.type === 'error' && (
          <ErrorState message={describeApiError(state.error).message} onRetry={editor.reload} />
        )}
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title={title} onBack={editor.back} />

      <EditorField label="着用日" error={errorOf('worn_on')}>
        <TextInput
          value={form.wornOn}
          onChangeText={editor.setWornOn}
          placeholder="2026/12/01"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="着用日"
          keyboardType="numbers-and-punctuation"
          editable={!editor.busy}
          style={[styles.input, errorOf('worn_on') !== null && styles.inputError]}
        />
      </EditorField>

      <EditorField label="活動地域" error={errorOf('region')}>
        <SelectField
          accessibilityLabel="活動地域"
          value={form.region ? Region.label(form.region) : '選択してください'}
          onPress={editor.openRegion}
        />
      </EditorField>

      <SceneField scene={form.scene} error={errorOf('scene')} disabled={editor.busy} onSelect={editor.setScene} />

      <EditorField label={`着用したアイテム（${form.items.length} / ${editor.maxItems}）`} error={errorOf('item_ids')}>
        <View style={styles.items}>
          {form.items.map((item) => (
            <WornRow key={item.id} item={item} onRemove={() => editor.toggleItem(item)} />
          ))}
          <PillButton label="アイテムを選ぶ" icon="plus" onPress={editor.openItems} disabled={editor.busy} />
        </View>
      </EditorField>

      {!editor.editing && (
        <View style={styles.evaluation}>
          <AppText size="lg" weight="extrabold" accessibilityRole="header">
            着用時の評価（任意）
          </AppText>
          <EvaluationFields
            value={editor.evaluation}
            onChange={editor.setEvaluation}
            memoError={errorOf('memo')}
            disabled={editor.busy}
          />
        </View>
      )}

      {editor.error && (
        <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert" style={styles.alert}>
          {editor.error.message}
        </AppText>
      )}
      <PillButton
        label={editor.editing ? '保存する' : '登録する'}
        variant="primary"
        size="lg"
        busy={editor.busy}
        submit
        onPress={() => void editor.submit()}
        style={styles.submit}
      />

      <Dialog visible={editor.dialog === 'region'} title="活動地域" onClose={editor.closeDialog}>
        <OptionList options={REGIONS} labelOf={Region.label} selected={form.region} onSelect={editor.setRegion} />
      </Dialog>
      <ItemPickerDialog
        visible={editor.dialog === 'items'}
        title="着用したアイテム"
        selected={form.items}
        max={editor.maxItems}
        onToggle={editor.toggleItem}
        onClose={editor.closeDialog}
      />
    </Screen>
  );
}

/**
 * 選んだアイテムの 1 行（× で外す）のコンポーネントです。
 *
 * @param props - アイテム・外すときの処理
 * @returns 描画する要素
 */
function WornRow({ item, onRemove }: { item: PickedItem; onRemove: () => void }) {
  const source = useMemo(() => (item.image_url ? { uri: item.image_url } : undefined), [item.image_url]);
  return (
    <View style={styles.itemRow}>
      <Photo source={source} alt={item.name} fit="contain" style={styles.itemPhoto} />
      <AppText size="md" weight="semibold" style={styles.itemName}>
        {item.name}
      </AppText>
      <IconButton icon="close" label={`${item.name}を外す`} size={20} onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  status: {
    paddingVertical: 25,
  },
  input: {
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderControl,
    borderRadius: radius.sm,
    backgroundColor: colors.inputBackground,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.lg,
    color: colors.text,
  },
  inputError: {
    borderColor: colors.danger,
  },
  items: {
    gap: spacing.xs,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.inputBackground,
  },
  itemPhoto: {
    width: 36,
    height: 36,
    borderRadius: radius.sm / 2,
  },
  itemName: {
    flex: 1,
  },
  evaluation: {
    marginBottom: spacing.md,
  },
  alert: {
    marginBottom: spacing.sm,
  },
  submit: {
    marginTop: spacing.sm,
  },
});
