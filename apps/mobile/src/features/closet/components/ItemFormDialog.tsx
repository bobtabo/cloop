/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Dialog, PillButton } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

import type { ActionResult } from '../hooks/useItemDetail';
import { useItemForm } from '../hooks/useItemForm';
import type { ItemAttributes, ItemDetail } from '../types';
import { ItemFields } from './ItemFields';

type ItemFormDialogProps = {
  visible: boolean;
  /** 編集するアイテム */
  item: ItemDetail;
  /** 保存の途中なら true */
  busy: boolean;
  onClose: () => void;
  /** 保存する処理（成功したら呼び出し元がダイアログを閉じる） */
  onSave: (attributes: ItemAttributes) => Promise<ActionResult>;
  /** 最新の内容を読み込む処理（保存が競合したとき） */
  onReload: () => void;
};

/**
 * アイテムの編集ダイアログのコンポーネントです（追加はアイテム登録フローで行います）。
 * 柄・素材・生地の厚さ・サイズ・購入ショップ・メモは「その他の項目」としてたたんで出します（#41）。
 *
 * @param props - 開いているか・アイテム・保存中か・閉じるときと保存するときの処理
 * @returns 描画する要素
 */
export function ItemFormDialog({ visible, item, busy, onClose, onSave, onReload }: ItemFormDialogProps) {
  const form = useItemForm(visible, item, onSave);

  return (
    <Dialog
      visible={visible}
      title="アイテムを編集"
      onClose={onClose}
      submit={{
        label: '保存する',
        onPress: () => void form.submit(),
        disabled: form.form.name.trim() === '',
        busy,
        network: true,
      }}
    >
      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <ItemFields
            form={form.form}
            onChange={form.setField}
            errorOf={form.errorOf}
            othersOpen={form.othersOpen}
            onToggleOthers={form.toggleOthers}
            disabled={busy}
          />
          {form.saveError && (
            <View style={styles.saveError}>
              <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert">
                {form.saveError.message}
              </AppText>
              {form.saveError.action === 'reload' && (
                // 読み込み直すと、入力欄も最新の内容に戻る
                <PillButton label="最新の内容を読み込む" icon="refresh" onPress={onReload} disabled={busy} submit />
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 420,
  },
  content: {
    gap: 7,
  },
  saveError: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
