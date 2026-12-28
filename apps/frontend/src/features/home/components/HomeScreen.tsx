/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import Link from 'next/link';

import { useWeather, WeatherCard } from '@/features/weather';
import { Icon, type IconName, PageTitle } from '@/shared/components';
import { useToday } from '@/shared/hooks/useToday';

const SHORTCUTS: { href: string; icon: IconName; label: string }[] = [
  { href: '/closet', icon: 'closet', label: 'クローゼット' },
  { href: '/closet/new', icon: 'camera', label: 'アイテム登録' },
  { href: '/history', icon: 'history', label: '着用履歴' },
];

/**
 * ホームの画面のコンポーネントです。
 * 今日の天気予報と、コーディネート提案への入口を出します（#41）。
 *
 * @returns 描画する要素
 */
export function HomeScreen() {
  // 開いたまま日付が変わったら、新しい日の予報を読み込む
  const weather = useWeather(useToday(), null);
  return (
    <>
      <PageTitle>ホーム</PageTitle>
      <div className="flex flex-col gap-4">
        <WeatherCard state={weather.state} onRetry={weather.reload} />
        <Link
          href="/suggest"
          className="flex min-h-[64px] items-center justify-center gap-2 rounded-full border border-primary-gradient-end bg-linear-to-b from-primary-gradient-start to-primary-gradient-end text-xl font-extrabold text-text-on-primary shadow-card"
        >
          <Icon name="sparkle" size={24} />
          コーディネートを提案
        </Link>
        <nav aria-label="ショートカット" className="grid grid-cols-3 gap-2">
          {SHORTCUTS.map((shortcut) => (
            <Link
              key={shortcut.href}
              href={shortcut.href}
              className="flex min-h-[80px] flex-col items-center justify-center gap-1 rounded-lg border border-border-soft bg-surface text-sm font-bold shadow-card"
            >
              <Icon name={shortcut.icon} size={26} />
              {shortcut.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
