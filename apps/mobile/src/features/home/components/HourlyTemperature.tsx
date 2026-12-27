/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { WeatherCondition } from '@cloop/shared';
import { StyleSheet, View } from 'react-native';

import { WeatherIcon } from '@/features/history';
import { AppText, Panel } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

import type { HourlyForecast } from '../types';

/**
 * 今日の気温の変化（朝・昼・夕方・夜）のコンポーネントです。朝晩の冷え込みや雨具の要否を、服を選ぶ前に確認できます。
 *
 * @param props - 時間帯ごとの予報
 * @returns 描画する要素
 */
export function HourlyTemperature({ forecasts }: { forecasts: HourlyForecast[] }) {
  const temperatures = forecasts.map((forecast) => forecast.celsius);
  const range = Math.max(...temperatures) - Math.min(...temperatures);

  return (
    <Panel title="今日の気温の変化" icon="temperature" style={styles.panel}>
      <View style={styles.row} accessibilityRole="list">
        {forecasts.map((forecast) => (
          <View
            key={forecast.label}
            style={styles.cell}
            accessible
            accessibilityLabel={`${forecast.label} ${forecast.hour}時 ${WeatherCondition.label(forecast.condition)} ${forecast.celsius}度 降水確率${forecast.precipitation}パーセント`}
          >
            <AppText size="sm" weight="bold">
              {forecast.label}
            </AppText>
            <AppText size="xs" color={colors.textMuted}>
              {`${forecast.hour}時`}
            </AppText>
            <WeatherIcon condition={forecast.condition} size={26} />
            <AppText size="lg" weight="extrabold">
              {`${forecast.celsius}°C`}
            </AppText>
            <AppText size="xs" color={forecast.precipitation >= 30 ? colors.rain : colors.textMuted}>
              {`降水 ${forecast.precipitation}%`}
            </AppText>
          </View>
        ))}
      </View>
      <AppText size="sm" weight="semibold" align="center" style={styles.note}>
        {range >= 7 ? `気温差 ${range}°C。朝晩は羽織りものがあると安心` : `気温差 ${range}°C。1日の気温の変化は小さめ`}
      </AppText>
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginBottom: spacing.lg,
    paddingBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  note: {
    marginTop: spacing.sm,
  },
});
