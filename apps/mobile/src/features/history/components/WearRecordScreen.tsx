/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describeApiError, fieldErrorMessageOf } from '@cloop/api';
import { Category, formatJapaneseDate } from '@cloop/shared';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Dialog,
  DialogMessage,
  ErrorState,
  Icon,
  Panel,
  Photo,
  PillButton,
  Screen,
  ScreenHeader,
} from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useWearRecord } from '../hooks/useWearRecord';
import { isEvaluated, type WearRecord, type WornItem } from '../types';
import { EvaluationFields } from './EvaluationFields';
import { EvaluationPanel } from './EvaluationPanel';
import { WearInfoPanel } from './WearInfoPanel';

/**
 * 着用履歴詳細の画面のコンポーネントです（#3）。
 * 評価の登録・編集、着用情報の編集、削除ができます。
 *
 * @param props - 着用履歴の ID
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function WearRecordScreen({ id }: { id: number }) {
  const detail = useWearRecord(id);
  const { state } = detail;

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="着用履歴" onBack={detail.back} />
      {state.type === 'loading' && (
        <ActivityIndicator color={colors.primary} accessibilityLabel="着用履歴を読み込み中" style={styles.status} />
      )}
      {state.type === 'notFound' && (
        <AppText size="sm" align="center" style={styles.status}>
          着用履歴が見つかりません。
        </AppText>
      )}
      {state.type === 'error' && <ErrorState message={describeApiError(state.error).message} onRetry={detail.reload} />}
      {state.type === 'loaded' && <RecordContent record={state.record} detail={detail} />}
    </Screen>
  );
}

/**
 * 読み込んだ着用履歴の中身（アイテム・着用情報・天気・評価・操作）のコンポーネントです。
 *
 * @param props - 着用履歴・画面の状態と操作
 * @returns 描画する要素
 */
function RecordContent({ record, detail }: { record: WearRecord; detail: ReturnType<typeof useWearRecord> }) {
  const memoError = detail.fieldErrors.find((error) => error.field === 'memo');

  return (
    <>
      <AppText size="xxl" weight="extrabold" align="center" style={styles.date}>
        {formatJapaneseDate(record.worn_on, { weekday: true })}
      </AppText>
      {detail.actionError && detail.dialog === null && (
        <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert" style={styles.alert}>
          {detail.actionError.message}
        </AppText>
      )}

      <Panel title="着用アイテム" icon="closet" style={styles.panel}>
        <View style={styles.items}>
          {record.items.map((item) => (
            <WornItemRow key={item.item_id} item={item} onOpen={() => detail.openItem(item.item_id)} />
          ))}
        </View>
      </Panel>

      <WearInfoPanel record={record} />
      <PillButton label="着用情報を編集" icon="edit" onPress={detail.openEdit} style={styles.action} />

      <EvaluationPanel record={record} />
      <PillButton
        label={isEvaluated(record) ? '評価を編集' : '評価を登録'}
        icon="like"
        variant={isEvaluated(record) ? 'default' : 'primary'}
        onPress={detail.openEvaluation}
        style={styles.action}
      />
      <PillButton
        label="着用履歴を削除"
        icon="trash"
        variant="danger"
        onPress={detail.openDelete}
        style={styles.action}
      />

      <Dialog
        visible={detail.dialog === 'evaluation'}
        title="着用時の評価"
        onClose={detail.closeDialog}
        submit={{
          label: '保存する',
          onPress: () => void detail.saveEvaluation(),
          busy: detail.busy === 'evaluation',
          network: true,
        }}
      >
        <EvaluationFields
          value={detail.evaluation}
          onChange={detail.setEvaluation}
          memoError={memoError ? fieldErrorMessageOf(memoError.code) : null}
          disabled={detail.busy !== null}
        />
        {detail.actionError && (
          <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert" style={styles.alert}>
            {detail.actionError.message}
          </AppText>
        )}
      </Dialog>
      <Dialog
        visible={detail.dialog === 'delete'}
        title="着用履歴を削除"
        onClose={detail.closeDialog}
        submit={{
          label: '削除する',
          variant: 'danger',
          onPress: () => void detail.remove(),
          busy: detail.busy === 'delete',
          network: true,
        }}
      >
        <DialogMessage>{`${formatJapaneseDate(record.worn_on, { weekday: true })}の着用履歴を削除します。元に戻せません。`}</DialogMessage>
        {detail.actionError && (
          <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert" style={styles.alert}>
            {detail.actionError.message}
          </AppText>
        )}
      </Dialog>
    </>
  );
}

/**
 * 着用したアイテムの 1 行のコンポーネントです。
 * クローゼットから削除したアイテムは開けません。
 *
 * @param props - 着用したアイテム・開くときの処理
 * @returns 描画する要素
 */
function WornItemRow({ item, onOpen }: { item: WornItem; onOpen: () => void }) {
  const source = useMemo(() => (item.image_url ? { uri: item.image_url } : undefined), [item.image_url]);
  const openable = !item.is_deleted;
  const category = Category.label(item.item_category);
  return (
    <Pressable
      onPress={onOpen}
      disabled={!openable}
      accessibilityRole={openable ? 'button' : undefined}
      accessibilityLabel={`${item.item_name}、${category}${openable ? '' : '（クローゼットから削除したアイテム）'}`}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <Photo source={source} fit="contain" style={styles.itemPhoto} />
      <View style={styles.itemText}>
        <AppText size="md" weight="bold">
          {item.item_name}
        </AppText>
        <AppText size="sm" color={colors.textMuted}>
          {openable ? category : `${category}（削除済み）`}
        </AppText>
      </View>
      {openable && <Icon name="right" size={18} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  status: {
    paddingVertical: 25,
  },
  alert: {
    marginVertical: spacing.sm,
  },
  action: {
    marginBottom: spacing.lg,
  },
  date: {
    marginBottom: spacing.md,
  },
  panel: {
    paddingBottom: spacing.sm,
  },
  items: {
    gap: spacing.xs,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxs,
  },
  pressed: {
    opacity: 0.7,
  },
  itemPhoto: {
    width: 52,
    height: 52,
    borderRadius: radius.sm,
  },
  itemText: {
    flex: 1,
  },
});
