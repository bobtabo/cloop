/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { WeatherCondition } from '@cloop/shared';
import { StyleSheet, View } from 'react-native';

import { AppText, Icon, WarmSurface } from '@/shared/components';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import type { Weather } from '../types';

/**
 * 今日の天気と、服装のアドバイスのコンポーネントです。
 *
 * @param props - 天気
 * @returns 描画する要素
 */
export function WeatherSummary({ weather }: { weather: Weather }) {
  return (
    <View style={styles.row}>
      <View
        style={styles.card}
        accessible
        accessibilityLabel={`${weather.area}の天気 最高${weather.highCelsius}度 最低${weather.lowCelsius}度 ${WeatherCondition.label(weather.condition)}`}
      >
        <Icon name="sun" size={46} color={colors.sunStroke} fill={colors.sun} />
        <View>
          <AppText size="sm" weight="bold">{`${weather.area}の天気`}</AppText>
          <AppText size="xxl" weight="extrabold">{`${weather.highCelsius}°C / ${weather.lowCelsius}°C`}</AppText>
          <AppText size="sm" weight="bold">
            {WeatherCondition.label(weather.condition)}
          </AppText>
        </View>
      </View>
      <WarmSurface style={styles.advice}>
        <AppText size="sm" weight="bold" style={styles.adviceText}>
          {weather.advice}
        </AppText>
      </WarmSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: spacing.lg,
  },
  card: {
    flex: 1.18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: 11,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.warmBorder,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  advice: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingLeft: 14,
    paddingRight: 10,
  },
  adviceText: {
    lineHeight: 21,
  },
});
