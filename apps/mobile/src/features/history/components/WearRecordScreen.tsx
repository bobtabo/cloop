/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describeApiError, fieldErrorMessageOf } from '@cloop/api';
import { Category, Feeling, Region, Scene, WeatherCondition } from '@cloop/shared';
import { type ReactNode, useMemo } from 'react';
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
import { formatDate } from '../types/date';
import { EvaluationFields } from './EvaluationFields';
import { FeelingIcon, WeatherIcon } from './WearIcons';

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
        {formatDate(record.worn_on)}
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
        <DialogMessage>{`${formatDate(record.worn_on)}の着用履歴を削除します。元に戻せません。`}</DialogMessage>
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
 * 着用情報と、着用日の天気のパネルのコンポーネントです。
 *
 * @param props - 着用履歴
 * @returns 描画する要素
 */
function WearInfoPanel({ record }: { record: WearRecord }) {
  const { weather } = record;
  const condition = weather.weather_condition ?? null;
  const observed = [
    weather.weather_condition,
    weather.high_celsius,
    weather.low_celsius,
    weather.precipitation_mm,
    weather.humidity_percent,
    weather.wind_speed_mps,
  ].some((value) => value !== null && value !== undefined);
  return (
    <Panel title="着用情報・天気" icon="pin" style={styles.panel}>
      <Row label="活動地域" value={Region.label(record.region)} />
      <Row label="着用シーン" value={record.scene ? Scene.label(record.scene) : '指定なし'} muted={!record.scene} />
      {observed ? (
        <>
          <Row
            label="天候"
            value={condition ? WeatherCondition.label(condition) : '不明'}
            muted={!condition}
            leading={condition && <WeatherIcon condition={condition} size={20} />}
          />
          <Row label="最高／最低気温" value={`${celsius(weather.high_celsius)} / ${celsius(weather.low_celsius)}`} />
          <Row label="降水量" value={unit(weather.precipitation_mm, ' mm')} />
          <Row label="湿度" value={unit(weather.humidity_percent, '%')} />
          <Row label="風速" value={unit(weather.wind_speed_mps, ' m/s')} last />
        </>
      ) : (
        <Row label="天気" value="取得できませんでした" muted last />
      )}
    </Panel>
  );
}

/**
 * 評価（体感評価・満足度・メモ）のパネルのコンポーネントです。
 *
 * @param props - 着用履歴
 * @returns 描画する要素
 */
function EvaluationPanel({ record }: { record: WearRecord }) {
  const { feeling, satisfaction } = record;
  return (
    <Panel title="評価" icon="like" style={styles.panel}>
      <Row
        label="体感評価"
        value={feeling ? Feeling.label(feeling) : '未登録'}
        muted={!feeling}
        leading={feeling && <FeelingIcon feeling={feeling} size={20} />}
      />
      <View
        style={styles.row}
        accessible
        accessibilityLabel={`満足度：${satisfaction ? `5段階中${satisfaction}` : '未登録'}`}
      >
        <AppText size="sm" weight="bold" color={colors.textMuted} style={styles.label}>
          満足度
        </AppText>
        {satisfaction ? (
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Icon
                key={value}
                name="star"
                size={20}
                color={value <= satisfaction ? colors.star : colors.starEmpty}
                // 満たない星は線だけにして、色以外でも区別できるようにする
                fill={value <= satisfaction ? colors.star : undefined}
              />
            ))}
          </View>
        ) : (
          <AppText size="md" color={colors.textMuted}>
            未登録
          </AppText>
        )}
      </View>
      <Row label="メモ" value={record.memo || 'なし'} muted={!record.memo} last />
    </Panel>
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

const celsius = (value: number | null | undefined) => (typeof value === 'number' ? `${Math.round(value)}°C` : '—');
const unit = (value: number | null | undefined, suffix: string) =>
  typeof value === 'number' ? `${value}${suffix}` : '—';

type RowProps = {
  label: string;
  value: string;
  muted?: boolean;
  leading?: ReactNode;
  last?: boolean;
};

/**
 * 詳細の 1 行（項目名と値）のコンポーネントです。
 *
 * @param props - 項目名・値・薄く表示するか・前に置く要素・最後の行か
 * @returns 描画する要素
 */
function Row({ label, value, muted, leading, last }: RowProps) {
  return (
    <View style={[styles.row, last && styles.lastRow]} accessible accessibilityLabel={`${label}：${value}`}>
      <AppText size="sm" weight="bold" color={colors.textMuted} style={styles.label}>
        {label}
      </AppText>
      <View style={styles.value}>
        {leading}
        <AppText size="md" weight="semibold" color={muted ? colors.textMuted : colors.text} style={styles.valueText}>
          {value}
        </AppText>
      </View>
    </View>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 40,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.border,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  label: {
    width: 108,
  },
  value: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  valueText: {
    flex: 1,
  },
  stars: {
    flexDirection: 'row',
    gap: spacing.xxs,
  },
});
