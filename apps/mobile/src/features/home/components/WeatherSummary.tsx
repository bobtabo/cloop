/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describeApiError } from '@cloop/api';

import { Region, WeatherCondition } from '@cloop/shared';

import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';

import { WeatherIcon } from '@/features/history';
import { AppText, ErrorState, Icon, PillButton, WarmSurface } from '@/shared/components';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import type { WeatherState } from '../hooks/useWeather';

/** 気象情報の出典。 */
const SOURCE = { name: 'Open-Meteo', url: 'https://open-meteo.com/' };

type WeatherSummaryProps = {
  state: WeatherState;
  onRetry: () => void;
  /** 活動地域を設定する */
  onSetRegion: () => void;
};

/**
 * 今日の天気予報のコンポーネントです。
 * 活動地域が未設定なら、設定の案内を出します。
 *
 * @param props - 読み込みの状態・再試行と活動地域の設定の操作
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function WeatherSummary({ state, onRetry, onSetRegion }: WeatherSummaryProps) {
  if (state.type === 'loading') {
    return (
      <View style={[styles.card, styles.center]}>
        <ActivityIndicator color={colors.primary} accessibilityLabel="天気予報を読み込み中" />
      </View>
    );
  }
  if (state.type === 'regionNotSet') {
    return (
      <WarmSurface style={styles.notice}>
        <View style={styles.noticeTitle}>
          <Icon name="pin" size={20} />
          <AppText size="md" weight="extrabold">
            活動地域が設定されていません
          </AppText>
        </View>
        <AppText size="sm">活動地域を設定すると、その地域の天気予報をもとに服装を提案します。</AppText>
        <PillButton label="活動地域を設定する" icon="settings" onPress={onSetRegion} />
      </WarmSurface>
    );
  }
  if (state.type === 'error') {
    return (
      <View style={styles.error}>
        <ErrorState message={describeApiError(state.error).message} onRetry={onRetry} />
      </View>
    );
  }

  const { forecast } = state;
  const condition = forecast.weather_condition ?? null;
  const conditionLabel = condition ? WeatherCondition.label(condition) : '天候不明';
  const area = Region.label(forecast.region);
  return (
    <View style={styles.card}>
      <View
        style={styles.main}
        accessible
        accessibilityLabel={`今日の${area}の天気 ${conditionLabel} 最高${spoken(forecast.high_celsius)} 最低${spoken(forecast.low_celsius)}`}
      >
        {condition ? <WeatherIcon condition={condition} size={46} /> : <Icon name="cloud" size={46} />}
        <View>
          <AppText size="sm" weight="bold">{`今日の${area}の天気`}</AppText>
          <AppText size="xxl" weight="extrabold">
            {`${celsius(forecast.high_celsius)} / ${celsius(forecast.low_celsius)}`}
          </AppText>
          <AppText size="sm" weight="bold">
            {conditionLabel}
          </AppText>
        </View>
      </View>
      <View style={styles.metrics}>
        <Metric label="降水確率" value={percent(forecast.precipitation_probability)} />
        <Metric label="湿度" value={percent(forecast.humidity_percent)} />
        <Metric label="風速" value={isNumber(forecast.wind_speed_mps) ? `${forecast.wind_speed_mps} m/s` : '—'} />
      </View>
      <Pressable
        onPress={() => void Linking.openURL(SOURCE.url)}
        accessibilityRole="link"
        accessibilityLabel={`出典：${SOURCE.name}（ブラウザで開く）`}
        hitSlop={8}
        style={styles.source}
      >
        <AppText size="xs" color={colors.textMuted}>
          出典：
          <AppText size="xs" color={colors.textMuted} style={styles.link}>
            {SOURCE.name}
          </AppText>
        </AppText>
      </Pressable>
    </View>
  );
}

/**
 * 予報の値の 1 つ（項目名と値）のコンポーネントです。
 *
 * @param props - 項目名・値
 * @returns 描画する要素
 */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric} accessible accessibilityLabel={`${label} ${value === '—' ? '不明' : value}`}>
      <AppText size="xs" color={colors.textMuted}>
        {label}
      </AppText>
      <AppText size="md" weight="bold">
        {value}
      </AppText>
    </View>
  );
}

/**
 * 数値が入っているかを返します。
 *
 * @param value - 数値
 * @returns 数値なら true
 */
const isNumber = (value: number | null | undefined): value is number => typeof value === 'number';
/**
 * 気温を表示用にします（値がなければ「—」）。
 *
 * @param value - 気温
 * @returns 表示用の文字列
 */
const celsius = (value: number | null | undefined) => (isNumber(value) ? `${Math.round(value)}°C` : '—');
/**
 * 気温を読み上げ用にします（値がなければ「不明」）。
 *
 * @param value - 気温
 * @returns 読み上げ用の文字列
 */
const spoken = (value: number | null | undefined) => (isNumber(value) ? `${Math.round(value)}度` : '不明');
/**
 * 割合を表示用にします（値がなければ「—」）。
 *
 * @param value - 割合
 * @returns 表示用の文字列
 */
const percent = (value: number | null | undefined) => (isNumber(value) ? `${value}%` : '—');

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    marginBottom: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.warmBorder,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  center: {
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  metrics: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metric: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceBright,
  },
  source: {
    alignSelf: 'flex-end',
  },
  link: {
    textDecorationLine: 'underline',
  },
  notice: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
    padding: spacing.md,
  },
  noticeTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  error: {
    marginBottom: spacing.lg,
  },
});
