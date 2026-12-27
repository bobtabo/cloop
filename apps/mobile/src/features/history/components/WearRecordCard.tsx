/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Feeling, WeatherCondition } from '@cloop/shared';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, ItemCollage } from '@/shared/components';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import type { WearRecord } from '../types';
import { formatDate } from '../types/date';
import { FeelingIcon, WeatherIcon } from './WearIcons';

/**
 * 着用履歴一覧の 1 件（日付・アイテム・天気・気温・体感評価）のコンポーネントです。
 *
 * @param props - 着用履歴・押したときの処理
 * @returns 描画する要素
 */
export function WearRecordCard({ record, onPress }: { record: WearRecord; onPress: () => void }) {
  const { weather, feeling } = record;
  const summary = [
    formatDate(record.date),
    record.items.map((item) => item.name).join('、'),
    weather &&
      `${WeatherCondition.label(weather.condition)}、最高${weather.highCelsius}度、最低${weather.lowCelsius}度`,
    feeling ? Feeling.label(feeling) : '評価なし',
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
      <ItemCollage items={record.items} style={styles.collage} />
      <View style={styles.text}>
        <AppText size="lg" weight="extrabold">
          {formatDate(record.date)}
        </AppText>
        {weather && (
          <View style={styles.row}>
            <WeatherIcon condition={weather.condition} />
            <View>
              <AppText size="sm" weight="semibold">
                {WeatherCondition.label(weather.condition)}
              </AppText>
              <AppText size="sm" color={colors.textMuted}>
                {weather.highCelsius}°C / {weather.lowCelsius}°C
              </AppText>
            </View>
          </View>
        )}
        <View style={styles.row}>
          {feeling ? <FeelingIcon feeling={feeling} /> : <Icon name="neutral" size={22} color={colors.dotInactive} />}
          <AppText size="sm" weight="semibold" color={feeling ? colors.text : colors.textMuted}>
            {feeling ? Feeling.label(feeling) : '評価なし'}
          </AppText>
        </View>
      </View>
      <Icon name="right" size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
