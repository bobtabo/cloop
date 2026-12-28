/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describeApiError } from '@cloop/api';
import { formatJapaneseDate, Region, today, WeatherCondition } from '@cloop/shared';
import Link from 'next/link';

import { ErrorState, Icon, type IconName, Spinner } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import type { WeatherState } from '../hooks/useWeather';

const CONDITION_ICONS: Record<string, { icon: IconName; color: string }> = {
  sunny: { icon: 'sun', color: 'text-sun' },
  cloudy: { icon: 'cloud', color: 'text-cloud' },
  rainy: { icon: 'rain', color: 'text-rain' },
  snowy: { icon: 'snow', color: 'text-snow' },
};

type WeatherCardProps = {
  state: WeatherState;
  onRetry: () => void;
};

/**
 * 天気予報のカードのコンポーネントです。
 * 出典（Open-Meteo）を出し、活動地域が未設定のときは設定を案内します（#41）。
 *
 * @param props - 天気予報の状態・再読み込みの処理
 * @returns 描画する要素
 */
export function WeatherCard({ state, onRetry }: WeatherCardProps) {
  if (state.type === 'loading') {
    return (
      <section
        aria-label="天気予報"
        className="flex min-h-[120px] items-center justify-center rounded-xl bg-surface shadow-card"
      >
        <Spinner label="天気予報を読み込み中" />
      </section>
    );
  }
  if (state.type === 'regionNotSet') {
    return (
      <section aria-label="天気予報" className="flex flex-col gap-2 rounded-xl bg-surface p-4 shadow-card">
        <p className="flex items-center gap-2 font-bold">
          <Icon name="pin" size={20} />
          活動地域が設定されていません
        </p>
        <p className="text-sm text-text-muted">活動地域を設定すると、その地域の天気予報をもとに服装を提案します。</p>
        <Link href="/mypage" className="font-bold text-primary underline">
          マイページで活動地域を設定する
        </Link>
      </section>
    );
  }
  if (state.type === 'error') {
    return (
      <section aria-label="天気予報">
        <ErrorState message={describeApiError(state.error).message} onRetry={onRetry} />
      </section>
    );
  }
  const { forecast } = state;
  const condition = forecast.weather_condition;
  const look = (condition && CONDITION_ICONS[condition]) || { icon: 'cloud' as const, color: 'text-cloud' };
  const dayLabel = forecast.date === today() ? '今日' : '明日';
  return (
    <section aria-label="天気予報" className="flex flex-col gap-3 rounded-xl bg-surface p-4 shadow-card">
      <p className="text-sm text-text-muted">
        {dayLabel}・{formatJapaneseDate(forecast.date, { weekday: true })}・{Region.label(forecast.region)}
      </p>
      <div className="flex items-center gap-4">
        <span className={cx('flex size-16 items-center justify-center rounded-full bg-surface-bright', look.color)}>
          <Icon name={look.icon} size={36} />
        </span>
        <div className="flex flex-col">
          <span className="text-xl font-extrabold">{condition ? WeatherCondition.label(condition) : '天候不明'}</span>
          <span className="text-lg">
            <span className="font-bold text-danger">
              <span className="sr-only">最高気温 </span>
              {celsius(forecast.high_celsius)}
            </span>
            <span aria-hidden="true" className="text-text-muted">
              {' / '}
            </span>
            <span className="font-bold text-primary">
              <span className="sr-only">最低気温 </span>
              {celsius(forecast.low_celsius)}
            </span>
          </span>
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-center text-sm">
        <Metric label="降水確率" value={percent(forecast.precipitation_probability)} />
        <Metric label="湿度" value={percent(forecast.humidity_percent)} />
        <Metric
          label="風速"
          value={
            forecast.wind_speed_mps === null || forecast.wind_speed_mps === undefined
              ? '—'
              : `${forecast.wind_speed_mps} m/s`
          }
        />
      </dl>
      <p className="text-right text-xs text-text-muted">
        出典：
        <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="underline">
          Open-Meteo
        </a>
      </p>
    </section>
  );
}

/**
 * 天気予報の項目の 1 つのコンポーネントです。
 *
 * @param props - 項目名・値
 * @returns 描画する要素
 */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-surface-bright px-2 py-1.5">
      <dt className="text-xs text-text-muted">{label}</dt>
      <dd className="font-bold">{value}</dd>
    </div>
  );
}

/**
 * 気温を表示用にします（値がなければ「—」）。
 *
 * @param value - 気温
 * @returns 表示用の文字列
 */
const celsius = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : `${Math.round(value)}℃`;

/**
 * 割合を表示用にします（値がなければ「—」）。
 *
 * @param value - 割合
 * @returns 表示用の文字列
 */
const percent = (value: number | null | undefined) => (value === null || value === undefined ? '—' : `${value}%`);
