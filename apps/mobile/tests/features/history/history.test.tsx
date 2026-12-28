/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMemoryTokenStore, errorMessages, fieldErrorMessageOf } from '@cloop/api';
import { addDays, formatJapaneseDate, formatSlashDate, today } from '@cloop/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useEffect, useState } from 'react';

import { ToastProvider } from '@/shared/components';

import { AuthSessionProvider } from '../../../src/features/auth/hooks/AuthSessionProvider';
import { HistoryScreen } from '../../../src/features/history/components/HistoryScreen';
import { WearCalendarScreen } from '../../../src/features/history/components/WearCalendarScreen';
import { WearRecordEditorScreen } from '../../../src/features/history/components/WearRecordEditorScreen';
import { WearRecordScreen } from '../../../src/features/history/components/WearRecordScreen';
import { periodRange } from '../../../src/features/history/hooks/useWearHistory';
import { WORN_ON_ERROR } from '../../../src/features/history/types';
import { BASE, fakeFetch, json, type Handler } from '../../helpers/api';

// 画面の切り替えを、テストの中の小さなスタックで行う
type MockHref = string | { pathname: string; params?: Record<string, string> };
const mockNavigation: { stack: MockHref[]; set: ((stack: MockHref[]) => void) | null } = { stack: [], set: null };
const mockGo = (stack: MockHref[]) => {
  mockNavigation.stack = stack;
  mockNavigation.set?.(stack);
};
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<{ useEffect: (effect: () => void, deps: unknown[]) => void }>('react');
  return {
    router: {
      push: jest.fn((href: MockHref) => mockGo([...mockNavigation.stack, href])),
      replace: jest.fn((href: MockHref) => mockGo([...mockNavigation.stack.slice(0, -1), href])),
      back: jest.fn(() => mockGo(mockNavigation.stack.slice(0, -1))),
    },
    useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
  };
});
jest.mock('@/shared/hooks/useOnline', () => ({ useOnline: () => true }));
jest.mock('@/shared/hooks/useAppActive', () => ({ useAppActive: () => undefined }));

/**
 * スタックの一番上の画面を出します。
 *
 * @returns 描画する要素
 */
function Flow() {
  const [stack, setStack] = useState<MockHref[]>(mockNavigation.stack);
  useEffect(() => {
    mockNavigation.set = setStack;
  }, []);
  const top = stack.at(-1) ?? '/history';
  const path = typeof top === 'string' ? top : top.pathname;
  const id = typeof top === 'string' ? undefined : Number(top.params?.id);
  if (path === '/history') return <HistoryScreen />;
  if (path === '/wear/calendar') return <WearCalendarScreen />;
  if (path === '/wear/new') return <WearRecordEditorScreen />;
  if (path === '/wear/edit') return <WearRecordEditorScreen key={id} id={id} />;
  if (path === '/wear/[id]') return <WearRecordScreen key={id} id={id!} />;
  return null;
}

const worn = (id: number, name: string, category = 'tops', deleted = false) => ({
  item_id: id,
  item_name: name,
  item_category: category,
  image_url: null,
  is_deleted: deleted,
});
const record = (id: number, wornOn: string, extra: Record<string, unknown> = {}) => ({
  id,
  worn_on: wornOn,
  region: 'tokyo',
  scene: 'work',
  items: [worn(1, 'ニット'), worn(3, 'デニム', 'bottoms')],
  weather: { weather_condition: 'sunny', high_celsius: 18, low_celsius: 9, precipitation_mm: 0 },
  feeling: null,
  satisfaction: null,
  memo: null,
  version: 3,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  ...extra,
});
const YESTERDAY = addDays(today(), -1);
const TODAY_RECORD = record(10, today(), { feeling: 'comfortable', satisfaction: 4 });
const YESTERDAY_RECORD = record(11, YESTERDAY);
const ITEMS = [
  { id: 1, name: 'ニット', category: 'tops', image_url: null, is_favorite: false },
  { id: 2, name: 'シャツ', category: 'tops', image_url: null, is_favorite: false },
];

/**
 * 着用履歴の画面を、偽物の API につないで描画します。
 *
 * @param routes - API の応答
 * @param start - はじめに開く画面
 * @returns 送ったリクエスト
 */
async function renderFlow(routes: Record<string, Handler> = {}, start: MockHref = '/history') {
  mockNavigation.stack = [start];
  const api = fakeFetch({
    'GET /auth/me': () => json(200, { login_provider: 'google', avatar_url: null }),
    'GET /wear-records': () => json(200, { items: [TODAY_RECORD, YESTERDAY_RECORD], next_cursor: null }),
    'GET /wear-records/10': () => json(200, TODAY_RECORD),
    'GET /wear-records/11': () => json(200, YESTERDAY_RECORD),
    'GET /settings': () => json(200, { region: 'osaka', temperature_tendency: 'normal', lifestyle: null, version: 1 }),
    'GET /items': () => json(200, { items: ITEMS, next_cursor: null }),
    ...routes,
  });
  await render(
    <AuthSessionProvider
      baseUrl={BASE}
      fetch={api.fetch}
      tokenStore={createMemoryTokenStore({ userId: 1, accessToken: 'jwt-1' })}
    >
      <ToastProvider>
        <Flow />
      </ToastProvider>
    </AuthSessionProvider>,
  );
  return api;
}

const queryOf = (request: Request) => new URL(request.url).searchParams;

describe('着用履歴の一覧', () => {
  it('新しい順に読み込み、未評価の履歴に印を付ける', async () => {
    const api = await renderFlow();
    expect(await screen.findByText(formatJapaneseDate(today(), { weekday: true }))).toBeOnTheScreen();
    expect(screen.getByText('ちょうど良かった')).toBeOnTheScreen();
    expect(screen.getByText('未評価')).toBeOnTheScreen();
    const query = queryOf(api.sent('GET', '/wear-records')[0]!);
    expect(query.get('sort')).toBe('worn_on');
    expect(query.get('sort_type')).toBe('desc');
    expect(query.get('limit')).toBe('30');
  });

  it('続きをカーソルで読み込む', async () => {
    const api = await renderFlow({
      'GET /wear-records': (request) =>
        queryOf(request).get('cursor') === 'next-1'
          ? json(200, { items: [record(12, addDays(today(), -5))], next_cursor: null })
          : json(200, { items: [TODAY_RECORD], next_cursor: 'next-1' }),
    });
    await fireEvent.press(await screen.findByRole('button', { name: 'さらに読み込む' }));
    expect(await screen.findByText(formatJapaneseDate(addDays(today(), -5), { weekday: true }))).toBeOnTheScreen();
    expect(api.sent('GET', '/wear-records')).toHaveLength(2);
  });

  it('期間・着用シーン・アイテムで絞り込む', async () => {
    const api = await renderFlow({
      'GET /wear-records': (request) =>
        queryOf(request).getAll('item_ids').includes('2')
          ? json(200, { items: [record(12, YESTERDAY, { items: [worn(2, 'シャツ')] })], next_cursor: null })
          : json(200, { items: [TODAY_RECORD, YESTERDAY_RECORD], next_cursor: null }),
    });
    await screen.findByText(formatJapaneseDate(today(), { weekday: true }));
    await fireEvent.press(screen.getByRole('button', { name: '絞り込み' }));
    await fireEvent.press(screen.getByRole('radio', { name: '今月' }));
    await fireEvent.press(screen.getByRole('button', { name: '休日' }));
    await fireEvent.press(screen.getByRole('button', { name: 'アイテムを選ぶ' }));
    await fireEvent.press(await screen.findByRole('checkbox', { name: 'シャツ、トップス' }));
    await fireEvent.press(screen.getByRole('button', { name: '決定' }));
    await fireEvent.press(screen.getByRole('button', { name: '閉じる' }));
    // 絞り込んだ結果の着用履歴だけを出す
    expect(
      await screen.findByRole('button', {
        name: `${formatJapaneseDate(YESTERDAY, { weekday: true })}。シャツ。晴れ、最高18度、最低9度。未評価`,
      }),
    ).toBeOnTheScreen();
    expect(screen.queryByText(formatJapaneseDate(today(), { weekday: true }))).toBeNull();
    await waitFor(() => {
      const query = queryOf(api.sent('GET', '/wear-records').at(-1)!);
      const range = periodRange('今月', today());
      expect(query.get('worn_on_from')).toBe(range.from);
      expect(query.get('worn_on_to')).toBe(range.to);
      expect(query.getAll('scenes')).toEqual(['holiday']);
      expect(query.getAll('item_ids')).toEqual(['2']);
    });
  });

  it('期間を、着用日の From・To にする', () => {
    expect(periodRange('先月', '2026-03-15')).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    expect(periodRange('今年', '2026-03-15')).toEqual({ from: '2026-01-01', to: '2026-12-31' });
    expect(periodRange('すべて', '2026-03-15')).toEqual({});
  });

  it('着用履歴が無ければ、登録を案内する', async () => {
    await renderFlow({ 'GET /wear-records': () => json(200, { items: [], next_cursor: null }) });
    expect(await screen.findByText('着用履歴はまだありません')).toBeOnTheScreen();
    // ヘッダーの「＋」と同じ名前の、案内の中のボタンを押す
    await fireEvent.press(screen.getAllByRole('button', { name: '着用履歴を登録' }).at(-1)!);
    expect(mockNavigation.stack.at(-1)).toBe('/wear/new');
  });
});

describe('着用履歴の詳細', () => {
  const open = { pathname: '/wear/[id]', params: { id: '11' } };

  it('着用情報・天気を出し、評価を登録する', async () => {
    let saved = false;
    const api = await renderFlow(
      {
        'GET /wear-records/11': () => json(200, saved ? record(11, YESTERDAY, { satisfaction: 5 }) : YESTERDAY_RECORD),
        'PUT /wear-records/11/evaluation/update': () => {
          saved = true;
          return json(200, { message: 'SUCCESS' });
        },
      },
      open,
    );
    expect(await screen.findByLabelText('天候：晴れ')).toBeOnTheScreen();
    expect(screen.getByLabelText('最高／最低気温：18°C / 9°C')).toBeOnTheScreen();
    expect(screen.getByLabelText('湿度：—')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: '評価を登録' }));
    await fireEvent.press(screen.getByRole('radio', { name: '星5' }));
    await fireEvent.changeText(screen.getByLabelText('メモ'), ' 快適 ');
    await fireEvent.press(screen.getByRole('button', { name: '保存する' }));
    expect(await screen.findByLabelText('満足度：5段階中5')).toBeOnTheScreen();
    expect(await api.sent('PUT', '/wear-records/11/evaluation/update')[0]!.json()).toEqual({
      feeling: null,
      satisfaction: 5,
      memo: '快適',
      version: 3,
    });
  });

  it('ほかで変わっていたら、案内して最新の評価を入力に読み込み直す', async () => {
    let changed = false;
    const api = await renderFlow(
      {
        'GET /wear-records/11': () =>
          json(
            200,
            changed ? record(11, YESTERDAY, { satisfaction: 2, memo: '別の端末', version: 4 }) : YESTERDAY_RECORD,
          ),
        'PUT /wear-records/11/evaluation/update': () => {
          changed = true;
          return json(409, { message: 'version_conflict' });
        },
      },
      open,
    );
    await fireEvent.press(await screen.findByRole('button', { name: '評価を登録' }));
    await fireEvent.press(screen.getByRole('radio', { name: '星3' }));
    await fireEvent.press(screen.getByRole('button', { name: '保存する' }));
    expect(await screen.findByText(errorMessages.version_conflict)).toBeOnTheScreen();
    await waitFor(() => expect(api.sent('GET', '/wear-records/11')).toHaveLength(2));
    expect(await screen.findByDisplayValue('別の端末')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: '星2' })).toBeChecked();
  });

  it('天候が分からなくても、一覧に気温を出す', async () => {
    await renderFlow({
      'GET /wear-records': () =>
        json(200, {
          items: [record(13, YESTERDAY, { weather: { weather_condition: null, high_celsius: 12, low_celsius: 4 } })],
          next_cursor: null,
        }),
    });
    expect(await screen.findByText('天候不明')).toBeOnTheScreen();
    expect(screen.getByText('12°C / 4°C')).toBeOnTheScreen();
  });

  it('不正な ID は問い合わせずに、見つからないとして出す', async () => {
    const api = await renderFlow({}, { pathname: '/wear/[id]', params: { id: 'abc' } });
    expect(await screen.findByText('着用履歴が見つかりません。')).toBeOnTheScreen();
    expect(api.requests.some((request) => request.url.includes('/wear-records'))).toBe(false);
  });

  it('削除したアイテムは開けない', async () => {
    await renderFlow(
      {
        'GET /wear-records/11': () =>
          json(200, record(11, YESTERDAY, { items: [worn(5, '古いコート', 'outer', true)] })),
      },
      open,
    );
    expect(await screen.findByLabelText('古いコート、アウター（クローゼットから削除したアイテム）')).toBeDisabled();
  });

  it('確認してから削除し、一覧に戻る', async () => {
    const api = await renderFlow({ 'DELETE /wear-records/11/delete': () => json(200, { message: 'SUCCESS' }) }, open);
    mockNavigation.stack = ['/history', open];
    await fireEvent.press(await screen.findByRole('button', { name: '着用履歴を削除' }));
    await fireEvent.press(screen.getByRole('button', { name: '削除する' }));
    await waitFor(() => expect(mockNavigation.stack).toEqual(['/history']));
    expect(await api.sent('DELETE', '/wear-records/11/delete')[0]!.json()).toEqual({ version: 3 });
  });
});

describe('着用履歴の登録・編集', () => {
  it('利用設定の活動地域と今日から始め、選んだアイテムと評価を冪等キーを付けて登録する', async () => {
    const api = await renderFlow(
      {
        'POST /wear-records/store': () => json(200, record(20, today())),
        'GET /wear-records/20': () => json(200, record(20, today())),
      },
      '/wear/new',
    );
    expect(await screen.findByRole('button', { name: '活動地域：大阪府' })).toBeOnTheScreen();
    expect(screen.getByLabelText('着用日')).toHaveDisplayValue(formatSlashDate(today()));
    await fireEvent.press(screen.getByRole('radio', { name: '外出' }));
    await fireEvent.press(screen.getByRole('button', { name: 'アイテムを選ぶ' }));
    await fireEvent.press(await screen.findByRole('checkbox', { name: 'ニット、トップス' }));
    await fireEvent.press(screen.getByRole('button', { name: '決定' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'ちょうど良かった' }));
    await fireEvent.press(screen.getByRole('button', { name: '登録する' }));
    await waitFor(() => expect(mockNavigation.stack.at(-1)).toEqual({ pathname: '/wear/[id]', params: { id: '20' } }));
    const [sent] = api.sent('POST', '/wear-records/store');
    expect(sent!.headers.get('Idempotency-Key')).toBeTruthy();
    expect(await sent!.json()).toEqual({
      worn_on: today(),
      region: 'osaka',
      scene: 'outing',
      item_ids: [1],
      feeling: 'comfortable',
      satisfaction: null,
      memo: null,
    });
  });

  it('未来の日付とアイテムなしは、送らずに知らせる', async () => {
    const api = await renderFlow({}, '/wear/new');
    await screen.findByRole('button', { name: '活動地域：大阪府' });
    await fireEvent.changeText(screen.getByLabelText('着用日'), formatSlashDate(addDays(today(), 1)));
    await fireEvent.press(screen.getByRole('button', { name: '登録する' }));
    expect(screen.getByText(WORN_ON_ERROR)).toBeOnTheScreen();
    expect(screen.getByText(fieldErrorMessageOf('required'))).toBeOnTheScreen();
    expect(api.sent('POST', '/wear-records/store')).toHaveLength(0);
  });

  it('着用情報をバージョンを付けて保存し、詳細に戻る', async () => {
    const edit = { pathname: '/wear/edit', params: { id: '11' } };
    const api = await renderFlow({ 'PUT /wear-records/11/update': () => json(200, { message: 'SUCCESS' }) }, edit);
    mockNavigation.stack = [{ pathname: '/wear/[id]', params: { id: '11' } }, edit];
    expect(await screen.findByLabelText('着用日')).toHaveDisplayValue(formatSlashDate(YESTERDAY));
    await fireEvent.press(screen.getByRole('radio', { name: '指定しない' }));
    await fireEvent.press(screen.getByRole('button', { name: 'デニムを外す' }));
    await fireEvent.press(screen.getByRole('button', { name: '保存する' }));
    await waitFor(() => expect(mockNavigation.stack).toEqual([{ pathname: '/wear/[id]', params: { id: '11' } }]));
    expect(await api.sent('PUT', '/wear-records/11/update')[0]!.json()).toEqual({
      worn_on: YESTERDAY,
      region: 'tokyo',
      scene: null,
      item_ids: [1],
      version: 3,
    });
  });
});

describe('着用履歴のカレンダー', () => {
  it('今月の着用履歴を読み込み、日を押すと詳細を開く', async () => {
    const api = await renderFlow(
      {
        'GET /wear-records/calendar': () =>
          json(200, { data: [{ date: today(), records: [{ id: 10, items: [worn(1, 'ニット')] }] }] }),
      },
      '/wear/calendar',
    );
    await fireEvent.press(
      await screen.findByRole('button', { name: `今日、${formatJapaneseDate(today(), { weekday: true })}、ニット` }),
    );
    expect(mockNavigation.stack.at(-1)).toEqual({ pathname: '/wear/[id]', params: { id: '10' } });
    expect(queryOf(api.sent('GET', '/wear-records/calendar')[0]!).get('month')).toBe(today().slice(0, 7));
  });
});
