/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { today } from '@cloop/shared';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '@/shared/components';

import { AuthProvider } from '../../../src/features/auth/hooks/AuthProvider';
import { HistoryScreen } from '../../../src/features/history/components/HistoryScreen';
import { NewWearRecordScreen } from '../../../src/features/history/components/NewWearRecordScreen';
import { WearRecordDetailScreen } from '../../../src/features/history/components/WearRecordDetailScreen';
import { WEAR_FILTER_DELAY_MS } from '../../../src/features/history/hooks/useWearRecords';
import { BASE, fakeFetch, type Handler, json } from '../../helpers/api';

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
const search = vi.hoisted(() => ({ id: '1' }));
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => '/history',
  useSearchParams: () => new URLSearchParams({ id: search.id }),
}));

const worn = (id: number, name: string, category: string, deleted = false) => ({
  item_id: id,
  item_name: name,
  item_category: category,
  image_url: null,
  is_deleted: deleted,
});

const record = (id: number, overrides: Record<string, unknown> = {}) => ({
  id,
  worn_on: '2026-12-20',
  region: 'tokyo',
  scene: 'work',
  items: [worn(1, '白シャツ', 'tops'), worn(2, 'デニム', 'bottoms')],
  weather: {
    weather_condition: 'cloudy',
    high_celsius: 12.3,
    low_celsius: 4.1,
    precipitation_mm: 0.5,
    humidity_percent: 60,
    wind_speed_mps: 2.1,
    observed_at: '2026-12-20T03:00:00Z',
  },
  version: 3,
  created_at: '2026-12-20T10:00:00Z',
  updated_at: '2026-12-20T10:00:00Z',
  feeling: null,
  satisfaction: null,
  memo: null,
  ...overrides,
});

const ITEMS = [
  { id: 1, name: '白シャツ', category: 'tops', color: 'white', brand: null, is_favorite: false, image_url: null },
  { id: 2, name: 'デニム', category: 'bottoms', color: 'navy', brand: null, is_favorite: false, image_url: null },
];

function renderWith(screenNode: ReactNode, routes: Record<string, Handler>) {
  const { fetch, requests } = fakeFetch({
    'GET /auth/me': () => json(200, { login_provider: 'google', avatar_url: null }),
    'GET /settings': () => json(200, { region: 'tokyo', temperature_tendency: 'normal', lifestyle: null, version: 1 }),
    'GET /items': () => json(200, { items: ITEMS, next_cursor: null }),
    ...routes,
  });
  render(
    <AuthProvider baseUrl={BASE} fetch={fetch}>
      <ToastProvider>{screenNode}</ToastProvider>
    </AuthProvider>,
  );
  const sent = (method: string, path: string) =>
    requests.filter((request) => request.method === method && new URL(request.url).pathname.endsWith(path));
  return { sent };
}

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const settle = () => act(() => vi.advanceTimersByTimeAsync(WEAR_FILTER_DELAY_MS));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  router.replace.mockReset();
  search.id = '1';
});

afterEach(() => {
  vi.useRealTimers();
});

describe('着用履歴の一覧', () => {
  it('着用日の新しい順に読み込み、未評価の履歴に印を付ける', async () => {
    const { sent } = renderWith(<HistoryScreen />, {
      'GET /wear-records': () =>
        json(200, { items: [record(1), record(2, { satisfaction: 4, feeling: 'comfortable' })], next_cursor: null }),
    });
    await settle();
    const list = await screen.findByRole('list', { name: '着用履歴' });
    const [first, second] = within(list).getAllByRole('link');
    expect(within(first!).getByText('未評価')).toBeInTheDocument();
    expect(within(second!).queryByText('未評価')).not.toBeInTheDocument();
    expect(within(second!).getByText('ちょうど良かった')).toBeInTheDocument();
    expect(first).toHaveAttribute('href', '/history/record?id=1');
    const query = new URL(sent('GET', '/wear-records')[0]!.url).searchParams;
    expect(query.get('sort')).toBe('worn_on');
    expect(query.get('sort_type')).toBe('desc');
  });

  it('絞り込み（期間・シーン・アイテム）を送り、続きを読み込める', async () => {
    const { sent } = renderWith(<HistoryScreen />, {
      'GET /wear-records': (request) =>
        new URL(request.url).searchParams.get('cursor')
          ? json(200, { items: [record(3)], next_cursor: null })
          : json(200, { items: [record(1)], next_cursor: 'next' }),
    });
    await settle();
    const u = user();
    await u.click(await screen.findByRole('button', { name: '絞り込み' }));
    const dialog = screen.getByRole('dialog', { name: '絞り込み' });
    await u.type(within(dialog).getByLabelText('から'), '2026-12-01');
    await u.click(within(dialog).getByRole('checkbox', { name: '休日' }));
    await u.click(within(dialog).getByRole('button', { name: 'アイテムを選ぶ' }));
    await u.click(await screen.findByRole('checkbox', { name: /デニム/ }));
    await u.click(screen.getByRole('button', { name: '決定' }));
    await u.click(within(dialog).getByRole('button', { name: '絞り込む' }));
    await settle();
    expect(await screen.findByRole('button', { name: '絞り込み（条件あり）' })).toBeInTheDocument();
    const query = new URL(sent('GET', '/wear-records').at(-1)!.url).searchParams;
    expect(query.get('worn_on_from')).toBe('2026-12-01');
    expect(query.getAll('scenes')).toEqual(['holiday']);
    expect(query.getAll('item_ids')).toEqual(['2']);

    await u.click(await screen.findByRole('button', { name: 'さらに読み込む' }));
    expect(await screen.findAllByRole('link', { name: /2026年12月20日/ })).toHaveLength(2);
    const more = new URL(sent('GET', '/wear-records').at(-1)!.url).searchParams;
    expect(more.get('cursor')).toBe('next');
    // 続きも同じ条件で読み込む
    expect(more.get('worn_on_from')).toBe('2026-12-01');
    expect(more.getAll('scenes')).toEqual(['holiday']);
    expect(more.getAll('item_ids')).toEqual(['2']);
    expect(more.get('sort_type')).toBe('desc');
  });

  it('着用履歴がなければ、登録を案内する', async () => {
    renderWith(<HistoryScreen />, { 'GET /wear-records': () => json(200, { items: [], next_cursor: null }) });
    await settle();
    expect(await screen.findByText('着用した服を記録しましょう')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /着用履歴を登録する/ })).toHaveAttribute('href', '/history/new');
  });

  it('カレンダーに切り替え、月を移り、日を選ぶとその日の履歴を出す', async () => {
    const month = today().slice(0, 7);
    const { sent } = renderWith(<HistoryScreen />, {
      'GET /wear-records': () => json(200, { items: [], next_cursor: null }),
      'GET /wear-records/calendar': (request) =>
        json(200, {
          data:
            new URL(request.url).searchParams.get('month') === month
              ? [{ date: `${month}-01`, records: [{ id: 7, items: [worn(1, '白シャツ', 'tops')] }] }]
              : [],
        }),
    });
    const u = user();
    await u.click(screen.getByRole('button', { name: 'カレンダーで見る' }));
    await u.click(await screen.findByRole('button', { name: /月1日、1 件の記録/ }));
    expect(screen.getByRole('link', { name: /白シャツ/ })).toHaveAttribute('href', '/history/record?id=7');
    expect(screen.getByRole('button', { name: '次の月' })).toBeDisabled();
    await u.click(screen.getByRole('button', { name: '前の月' }));
    await screen.findByRole('button', { name: /月1日、記録なし/ });
    expect(new URL(sent('GET', '/wear-records/calendar').at(-1)!.url).searchParams.get('month')).not.toBe(month);
  });
});

describe('着用履歴の詳細', () => {
  it('気象と、削除済みのアイテムを出す', async () => {
    renderWith(<WearRecordDetailScreen />, {
      'GET /wear-records/1': () =>
        json(200, record(1, { items: [worn(1, '白シャツ', 'tops'), worn(2, 'デニム', 'bottoms', true)] })),
    });
    expect(await screen.findByText('くもり')).toBeInTheDocument();
    expect(screen.getByText('12.3℃ / 4.1℃')).toBeInTheDocument();
    expect(screen.getByText('0.5 mm')).toBeInTheDocument();
    expect(screen.getByText('（クローゼットに無いアイテム）')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /白シャツ/ })).toHaveAttribute('href', '/closet/item?id=1');
    expect(screen.queryByRole('link', { name: /デニム/ })).not.toBeInTheDocument();
  });

  it('評価を version 付きで登録し、読み込み直す', async () => {
    let evaluated = false;
    const { sent } = renderWith(<WearRecordDetailScreen />, {
      'GET /wear-records/1': () =>
        json(
          200,
          evaluated ? record(1, { feeling: 'cold', satisfaction: 2, memo: '寒かった', version: 4 }) : record(1),
        ),
      'PUT /wear-records/1/evaluation/update': () => {
        evaluated = true;
        return json(200, { message: 'ok' });
      },
    });
    const u = user();
    await u.click(await screen.findByRole('button', { name: '評価する' }));
    const dialog = screen.getByRole('dialog', { name: '評価する' });
    await u.click(within(dialog).getByRole('radio', { name: '寒かった' }));
    await u.click(within(dialog).getByRole('radio', { name: '星 2' }));
    await u.type(within(dialog).getByLabelText(/メモ/), '寒かった');
    await u.click(within(dialog).getByRole('button', { name: '保存する' }));
    expect(await screen.findByText('星 2（5 段階）')).toBeInTheDocument();
    expect(await sent('PUT', '/evaluation/update')[0]!.json()).toEqual({
      feeling: 'cold',
      satisfaction: 2,
      memo: '寒かった',
      version: 3,
    });
  });

  it('ほかの操作で変わっていたら（409）、最新の内容を読み込める', async () => {
    // ほかの端末で評価済みになっている
    let latest = false;
    renderWith(<WearRecordDetailScreen />, {
      'GET /wear-records/1': () =>
        json(200, latest ? record(1, { feeling: 'hot', satisfaction: 3, version: 4 }) : record(1)),
      'PUT /wear-records/1/evaluation/update': () => {
        latest = true;
        return json(409, { message: 'version_conflict' });
      },
    });
    const u = user();
    await u.click(await screen.findByRole('button', { name: '評価する' }));
    await u.click(screen.getByRole('radio', { name: '星 5' }));
    await u.click(screen.getByRole('button', { name: '保存する' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('ほかの操作で内容が変わっています');
    await u.click(screen.getByRole('button', { name: '最新の内容を読み込む' }));
    expect(screen.queryByRole('dialog', { name: '評価する' })).not.toBeInTheDocument();
    expect(await screen.findByText('星 3（5 段階）')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '評価を編集' })).toBeInTheDocument();
  });

  it('削除の前に変わっていたら（409）、最新の内容を読み込んで新しい版で削除し直せる', async () => {
    let latest = false;
    const { sent } = renderWith(<WearRecordDetailScreen />, {
      'GET /wear-records/1': () => json(200, latest ? record(1, { version: 4 }) : record(1)),
      'DELETE /wear-records/1/delete': (request) =>
        request
          .clone()
          .json()
          .then((body: { version: number }) => {
            if (body.version === 3) {
              latest = true;
              return json(409, { message: 'version_conflict' });
            }
            return json(200, { message: 'ok' });
          }),
    });
    const u = user();
    await u.click(await screen.findByRole('button', { name: '削除' }));
    await u.click(
      within(screen.getByRole('dialog', { name: '着用履歴を削除' })).getByRole('button', { name: '削除する' }),
    );
    await u.click(await screen.findByRole('button', { name: '最新の内容を読み込む' }));
    await vi.waitFor(() => expect(sent('GET', '/wear-records/1')).toHaveLength(2));
    await u.click(await screen.findByRole('button', { name: '削除' }));
    await u.click(
      within(screen.getByRole('dialog', { name: '着用履歴を削除' })).getByRole('button', { name: '削除する' }),
    );
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/history'));
    const versions = await Promise.all(
      sent('DELETE', '/delete').map((request) => request.json().then((body: { version: number }) => body.version)),
    );
    expect(versions).toEqual([3, 4]);
  });

  it('着用情報を編集する。着用日を変えると、気象を取り直す旨を出す', async () => {
    const { sent } = renderWith(<WearRecordDetailScreen />, {
      'GET /wear-records/1': () => json(200, record(1)),
      'PUT /wear-records/1/update': () => json(200, { message: 'ok' }),
    });
    const u = user();
    await u.click(await screen.findByRole('button', { name: '着用情報を編集' }));
    const dialog = screen.getByRole('dialog', { name: '着用情報を編集' });
    expect(within(dialog).queryByText(/気象の観測値を取得し直します/)).not.toBeInTheDocument();
    const date = within(dialog).getByLabelText(/着用日/);
    await u.clear(date);
    await u.type(date, '2026-12-19');
    expect(within(dialog).getByText(/気象の観測値を取得し直します/)).toBeInTheDocument();
    await u.click(within(dialog).getByRole('button', { name: 'デニムを外す' }));
    await u.click(within(dialog).getByRole('button', { name: '保存する' }));
    await vi.waitFor(() => expect(sent('PUT', '/update')).toHaveLength(1));
    expect(await sent('PUT', '/update')[0]!.json()).toEqual({
      worn_on: '2026-12-19',
      region: 'tokyo',
      scene: 'work',
      item_ids: [1],
      version: 3,
    });
  });

  it('編集中にアイテムを選ぶダイアログを Esc で閉じても、編集のダイアログは閉じない', async () => {
    renderWith(<WearRecordDetailScreen />, { 'GET /wear-records/1': () => json(200, record(1)) });
    const u = user();
    await u.click(await screen.findByRole('button', { name: '着用情報を編集' }));
    await u.click(screen.getByRole('button', { name: 'アイテムを選ぶ' }));
    const picker = await screen.findByRole('dialog', { name: '着用したアイテム' });
    fireEvent(picker, new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog', { name: '着用したアイテム' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: '着用情報を編集' })).toBeInTheDocument();
  });

  it('確認してから削除し、一覧へ戻る', async () => {
    const { sent } = renderWith(<WearRecordDetailScreen />, {
      'GET /wear-records/1': () => json(200, record(1)),
      'DELETE /wear-records/1/delete': () => json(200, { message: 'ok' }),
    });
    const u = user();
    await u.click(await screen.findByRole('button', { name: '削除' }));
    await u.click(
      within(screen.getByRole('dialog', { name: '着用履歴を削除' })).getByRole('button', { name: '削除する' }),
    );
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/history'));
    expect(await sent('DELETE', '/delete')[0]!.json()).toEqual({ version: 3 });
    expect(await screen.findByText('着用履歴を削除しました')).toBeInTheDocument();
  });

  it('見つからなければ、その旨を出す', async () => {
    renderWith(<WearRecordDetailScreen />, { 'GET /wear-records/1': () => json(404, { message: 'not_found' }) });
    expect(await screen.findByText(/対象が見つかりません/)).toBeInTheDocument();
  });
});

describe('着用履歴の登録', () => {
  it('アイテムを選び、評価とともに冪等キーを付けて登録し、詳細を開く', async () => {
    const { sent } = renderWith(<NewWearRecordScreen />, {
      'POST /wear-records/store': () => json(200, record(9)),
    });
    const u = user();
    await screen.findByDisplayValue('東京都');
    await u.click(screen.getByRole('button', { name: 'アイテムを選ぶ' }));
    await u.click(await screen.findByRole('checkbox', { name: /白シャツ/ }));
    await u.click(screen.getByRole('button', { name: '決定' }));
    await u.click(screen.getByRole('radio', { name: 'ちょうど良かった' }));
    await u.click(screen.getByRole('button', { name: '登録する' }));
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/history/record?id=9'));
    const request = sent('POST', '/wear-records/store')[0]!;
    expect(request.headers.get('Idempotency-Key')).toBeTruthy();
    expect(await request.json()).toEqual({
      worn_on: today(),
      region: 'tokyo',
      scene: null,
      item_ids: [1],
      feeling: 'comfortable',
      satisfaction: null,
      memo: null,
    });
  });

  it('通信に失敗して登録し直しても、同じ冪等キーを送る', async () => {
    let calls = 0;
    const { sent } = renderWith(<NewWearRecordScreen />, {
      'POST /wear-records/store': () => {
        if (++calls === 1) throw new TypeError('network');
        return json(200, record(9));
      },
    });
    const u = user();
    await screen.findByDisplayValue('東京都');
    await u.click(screen.getByRole('button', { name: 'アイテムを選ぶ' }));
    await u.click(await screen.findByRole('checkbox', { name: /白シャツ/ }));
    await u.click(screen.getByRole('button', { name: '決定' }));
    await u.click(screen.getByRole('button', { name: '登録する' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: '登録する' }));
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/history/record?id=9'));
    const [first, second] = sent('POST', '/wear-records/store');
    expect(first!.headers.get('Idempotency-Key')).toBeTruthy();
    expect(second!.headers.get('Idempotency-Key')).toBe(first!.headers.get('Idempotency-Key'));
  });

  it('アイテムがない・未来の日付なら、送らずにエラーを出す', async () => {
    const { sent } = renderWith(<NewWearRecordScreen />, {});
    const u = user();
    await screen.findByDisplayValue('東京都');
    const date = screen.getByLabelText(/着用日/);
    await u.clear(date);
    await u.type(date, '2999-01-01');
    await u.click(screen.getByRole('button', { name: '登録する' }));
    expect(screen.getByText('今日以前の日付を選んでください。')).toBeInTheDocument();
    expect(screen.getByText('アイテムを 1 つ以上選んでください。')).toBeInTheDocument();
    expect(sent('POST', '/wear-records/store')).toHaveLength(0);
  });

  it('アイテムの検索欄で Enter を押しても、登録しない', async () => {
    const { sent } = renderWith(<NewWearRecordScreen />, {});
    const u = user();
    await screen.findByDisplayValue('東京都');
    await u.click(screen.getByRole('button', { name: 'アイテムを選ぶ' }));
    await u.type(screen.getByLabelText('キーワードで絞り込む'), 'シャツ{Enter}');
    expect(screen.queryByText('アイテムを 1 つ以上選んでください。')).not.toBeInTheDocument();
    expect(sent('POST', '/wear-records/store')).toHaveLength(0);
  });
});
