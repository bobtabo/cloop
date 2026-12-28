/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Region, Scene, WeatherCondition } from '@cloop/shared';

import { StyleSheet } from 'react-native';

import { Panel } from '@/shared/components';
import { spacing } from '@/shared/theme';

import type { WearRecord } from '../types';
import { DetailRow } from './DetailRow';
import { WeatherIcon } from './WearIcons';

/**
 * 気温を表示用にします（値がなければ「—」）。
 *
 * @param value - 気温
 * @returns 表示用の文字列
 */
const celsius = (value: number | null | undefined) => (typeof value === 'number' ? `${Math.round(value)}°C` : '—');
/**
 * 数値に単位を付けます（値がなければ「—」）。
 *
 * @param value - 数値
 * @param suffix - 単位
 * @returns 表示用の文字列
 */
const unit = (value: number | null | undefined, suffix: string) =>
  typeof value === 'number' ? `${value}${suffix}` : '—';

/**
 * 着用情報と、着用日の天気のパネルのコンポーネントです。
 *
 * @param props - 着用履歴
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function WearInfoPanel({ record }: { record: WearRecord }) {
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
      <DetailRow label="活動地域" value={Region.label(record.region)} />
      <DetailRow
        label="着用シーン"
        value={record.scene ? Scene.label(record.scene) : '指定なし'}
        muted={!record.scene}
      />
      {observed ? (
        <>
          <DetailRow
            label="天候"
            value={condition ? WeatherCondition.label(condition) : '不明'}
            muted={!condition}
            leading={condition && <WeatherIcon condition={condition} size={20} />}
          />
          <DetailRow
            label="最高／最低気温"
            value={`${celsius(weather.high_celsius)} / ${celsius(weather.low_celsius)}`}
          />
          <DetailRow label="降水量" value={unit(weather.precipitation_mm, ' mm')} />
          <DetailRow label="湿度" value={unit(weather.humidity_percent, '%')} />
          <DetailRow label="風速" value={unit(weather.wind_speed_mps, ' m/s')} last />
        </>
      ) : (
        <DetailRow label="天気" value="取得できませんでした" muted last />
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingBottom: spacing.sm,
  },
});
