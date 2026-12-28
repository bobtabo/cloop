/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Feeling, formatJapaneseDate, WeatherCondition } from '@cloop/shared';

import { useMemo } from 'react';

import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, ItemCollage } from '@/shared/components';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import { isEvaluated, type WearRecord } from '../types';
import { FeelingIcon, WeatherIcon } from './WearIcons';

/**
 * 着用履歴一覧の 1 件（日付・アイテム・天気・気温・体感評価）のコンポーネントです。
 *
 * @param props - 着用履歴・押したときの処理
 * @returns 描画する要素
 */
export function WearRecordCard({ record, onPress }: { record: WearRecord; onPress: () => void }) {
  const { weather, feeling } = record;
  const condition = weather.weather_condition ?? null;
  const items = useMemo(
    () => record.items.map((item) => ({ id: item.item_id, image_url: item.image_url })),
    [record.items],
  );
  const evaluated = isEvaluated(record);
  const temperature = [celsius(weather.high_celsius), celsius(weather.low_celsius)].join(' / ');
  // 天候が分からなくても、気温が分かれば出す
  const observed = condition !== null || hasValue(weather.high_celsius) || hasValue(weather.low_celsius);
  const summary = [
    formatJapaneseDate(record.worn_on, { weekday: true }),
    record.items.map((item) => item.item_name).join('、'),
    observed &&
      `${condition ? WeatherCondition.label(condition) : '天候不明'}、最高${spoken(weather.high_celsius)}、最低${spoken(weather.low_celsius)}`,
    feeling ? Feeling.label(feeling) : evaluated ? '評価あり' : '未評価',
  ]
    .filter(Boolean)
    .join('。');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={summary}
      accessibilityHint="着用履歴の詳細を開きます"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <ItemCollage items={items} style={styles.collage} />
      <View style={styles.text}>
        <AppText size="lg" weight="extrabold">
          {formatJapaneseDate(record.worn_on, { weekday: true })}
        </AppText>
        {observed && (
          <View style={styles.row}>
            {condition ? (
              <WeatherIcon condition={condition} />
            ) : (
              <Icon name="temperature" size={22} color={colors.textMuted} />
            )}
            <View>
              <AppText size="sm" weight="semibold">
                {condition ? WeatherCondition.label(condition) : '天候不明'}
              </AppText>
              <AppText size="sm" color={colors.textMuted}>
                {temperature}
              </AppText>
            </View>
          </View>
        )}
        {evaluated ? (
          <View style={styles.row}>
            {feeling ? <FeelingIcon feeling={feeling} /> : <Icon name="like" size={22} color={colors.primary} />}
            <AppText size="sm" weight="semibold">
              {feeling ? Feeling.label(feeling) : '評価あり'}
            </AppText>
          </View>
        ) : (
          <View style={styles.unrated}>
            <AppText size="xs" weight="bold" color={colors.primary}>
              未評価
            </AppText>
          </View>
        )}
      </View>
      <Icon name="right" size={20} />
    </Pressable>
  );
}

/**
 * 数値が入っているかを返します。
 *
 * @param value - 数値
 * @returns 数値なら true
 */
const hasValue = (value: number | null | undefined) => typeof value === 'number';
/**
 * 気温を表示用にします（値がなければ「—」）。
 *
 * @param value - 気温
 * @returns 表示用の文字列
 */
const celsius = (value: number | null | undefined) => (typeof value === 'number' ? `${Math.round(value)}°C` : '—');
/**
 * 気温を読み上げ用にします（値がなければ「不明」）。
 *
 * @param value - 気温
 * @returns 読み上げ用の文字列
 */
const spoken = (value: number | null | undefined) => (typeof value === 'number' ? `${Math.round(value)}度` : '不明');

const styles = StyleSheet.create({
  unrated: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    paddingRight: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  pressed: {
    opacity: 0.8,
  },
  collage: {
    width: 92,
    height: 100,
  },
  text: {
    flex: 1,
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
