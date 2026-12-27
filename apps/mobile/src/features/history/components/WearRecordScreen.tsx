/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category, Feeling, Region, Scene, WeatherCondition } from '@cloop/shared';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, Panel, Photo, Screen, ScreenHeader } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useWearRecord } from '../hooks/useWearRecord';
import { formatDate } from '../types/date';
import { FeelingIcon, WeatherIcon } from './WearIcons';

/**
 * 着用履歴詳細のコンポーネントです。着用情報・気象情報・評価情報を表示します（#3 §5.3）。
 *
 * @param props - 着用履歴 ID
 * @returns 描画する要素
 */
export function WearRecordScreen({ id }: { id: string }) {
  const detail = useWearRecord(id);
  const { record } = detail;

  if (!record) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="着用履歴" onBack={detail.back} />
        <AppText size="sm" align="center" style={styles.empty}>
          着用履歴が見つかりません。
        </AppText>
      </Screen>
    );
  }

  const { weather, feeling, satisfaction } = record;

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="着用履歴" onBack={detail.back} />
      <AppText size="xxl" weight="extrabold" align="center" style={styles.date}>
        {formatDate(record.date)}
      </AppText>

      <Panel title="着用アイテム" icon="closet" style={styles.panel}>
        <View style={styles.items}>
          {record.items.map((item) => {
            const openable = detail.canOpenItem(item.id);
            return (
              <Pressable
                key={item.id}
                onPress={() => detail.openItem(item.id)}
                disabled={!openable}
                accessibilityRole={openable ? 'button' : undefined}
                accessibilityLabel={`${item.name}、${Category.label(item.category)}${openable ? '' : '（クローゼットに無いアイテム）'}`}
                style={({ pressed }) => [styles.item, pressed && styles.pressed]}
              >
                <Photo source={item.image} fit="contain" style={styles.itemPhoto} />
                <View style={styles.itemText}>
                  <AppText size="md" weight="bold">
                    {item.name}
                  </AppText>
                  <AppText size="sm" color={colors.textMuted}>
                    {openable
                      ? Category.label(item.category)
                      : `${Category.label(item.category)}（クローゼットに無い）`}
                  </AppText>
                </View>
                {openable && <Icon name="right" size={18} />}
              </Pressable>
            );
          })}
        </View>
      </Panel>

      <Panel title="着用情報・天気" icon="pin" style={styles.panel}>
        <Row label="活動地域" value={Region.label(record.area)} />
        <Row label="着用シーン" value={record.scene ? Scene.label(record.scene) : '未登録'} muted={!record.scene} />
        {weather ? (
          <>
            <Row
              label="天候"
              value={WeatherCondition.label(weather.condition)}
              leading={<WeatherIcon condition={weather.condition} size={20} />}
            />
            <Row label="最高／最低気温" value={`${weather.highCelsius}°C / ${weather.lowCelsius}°C`} last />
          </>
        ) : (
          <Row label="天候" value="取得前" muted last />
        )}
      </Panel>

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
        <Row label="メモ" value={record.memo ?? 'なし'} muted={!record.memo} last />
      </Panel>
    </Screen>
  );
}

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
  empty: {
    paddingVertical: 25,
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
