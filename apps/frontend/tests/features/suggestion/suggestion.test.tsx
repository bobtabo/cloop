/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { today, tomorrow } from '@cloop/shared';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '@/shared/components';

import { AuthProvider } from '../../../src/features/auth/hooks/AuthProvider';
import { SuggestionScreen } from '../../../src/features/suggestion/components/SuggestionScreen';
import { POLL_INTERVAL_MS, POLL_TIMEOUT_MS } from '../../../src/shared/lib/job';
import { BASE, fakeFetch, type Handler, json } from '../../helpers/api';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }), usePathname: () => '/suggest' }));

const item = (id: number, name: string, category: string) => ({ id, name, category, image_url: null });
const SHIRT = item(1, '白シャツ', 'tops');
const DENIM = item(2, 'デニム', 'bottoms');
const COAT = item(3, 'ネイビーのコート', 'outer');
const KNIT = item(4, 'ニット', 'tops');

const SUGGESTION = {
  outfits: [
    { items: [SHIRT, DENIM, COAT], reason: '朝晩は冷えるため、コートを合わせました。' },
    { items: [KNIT, DENIM], reason: '暖かいニットで。' },
  ],
  candidates: [
    { category: 'tops', items: [SHIRT, KNIT] },
    { category: 'outer', items: [COAT] },
  ],
};

const setFor = (targetDate: string, latest = SUGGESTION) => ({
  condition: { target_date: targetDate, region: 'tokyo', scene: 'work', wanted_item_ids: [], avoided_item_ids: [] },
  weather: { region: 'tokyo', date: targetDate, weather_condition: 'sunny', high_celsius: 14, low_celsius: 5 },
  initial: SUGGESTION,
  latest,
});

const completed = (result: unknown) => () =>
  json(200, { job_id: 'job-1', type: 'suggestion', status: 'completed', result });

function renderSuggestion(routes: Record<string, Handler>) {
  const { fetch, requests } = fakeFetch({
    'GET /auth/me': () => json(200, { login_provider: 'google', avatar_url: null }),
    'GET /settings': () => json(200, { region: 'tokyo', temperature_tendency: 'normal', lifestyle: null, version: 1 }),
    'GET /weather/forecast': () =>
      json(200, { region: 'tokyo', date: today(), weather_condition: 'sunny', high_celsius: 14, low_celsius: 5 }),
    'POST /suggestions/store': () => json(202, { job_id: 'job-1', status: 'queued' }),
    'POST /suggestion-regenerations/store': () => json(202, { job_id: 'job-2', status: 'queued' }),
    ...routes,
  });
  render(
    <AuthProvider baseUrl={BASE} fetch={fetch}>
      <ToastProvider>
        <SuggestionScreen />
      </ToastProvider>
    </AuthProvider>,
  );
  const sent = (method: string, path: string) =>
    requests.filter((request) => request.method === method && new URL(request.url).pathname.endsWith(path));
  return { sent };
}

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const poll = () => act(() => vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS));

/** 既定の条件で提案し、提案結果まで進む。 */
async function suggest() {
  const u = user();
  const submit = await screen.findByRole('button', { name: '提案する' });
  await screen.findByDisplayValue('東京都');
  await u.click(submit);
  await poll();
  await screen.findByRole('heading', { name: '提案結果' });
  return u;
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('提案の条件', () => {
  it('活動地域の既定値は利用設定で、条件を送って提案する', async () => {
    const { sent } = renderSuggestion({ 'GET /jobs/job-1': completed(setFor(today())) });
    const u = user();
    await screen.findByDisplayValue('東京都');
    await u.click(screen.getByRole('radio', { name: '明日' }));
    await u.selectOptions(screen.getByLabelText('着用シーン（任意）'), 'holiday');
    await u.click(screen.getByRole('button', { name: '提案する' }));
    expect(screen.getByRole('heading', { name: 'AI がコーディネートを考えています' })).toBeInTheDocument();
    expect(await sent('POST', '/suggestions/store')[0]!.json()).toEqual({
      target_date: tomorrow(),
      region: 'tokyo',
      scene: 'holiday',
      wanted_item_ids: [],
      avoided_item_ids: [],
    });
  });

  it('着用したいアイテムを選ぶと、避けたいアイテムでは選べない', async () => {
    const { sent } = renderSuggestion({
      'GET /items': () =>
        json(200, { items: [{ ...SHIRT, color: 'white', brand: null, is_favorite: false }], next_cursor: null }),
      'GET /jobs/job-1': completed(setFor(today())),
    });
    const u = user();
    await screen.findByDisplayValue('東京都');
    const wanted = screen.getByRole('region', { name: '着用したいアイテム（任意）' });
    await u.click(within(wanted).getByRole('button', { name: 'アイテムを選ぶ' }));
    // 検索欄で Enter を押しても、提案を始めない
    await u.type(screen.getByLabelText('キーワードで絞り込む'), 'シャツ{Enter}');
    expect(sent('POST', '/suggestions/store')).toHaveLength(0);
    await u.click(await screen.findByRole('checkbox', { name: /白シャツ/ }));
    await u.click(screen.getByRole('button', { name: '決定' }));
    expect(within(wanted).getByText('白シャツ')).toBeInTheDocument();
    const avoided = screen.getByRole('region', { name: '避けたいアイテム（任意）' });
    await u.click(within(avoided).getByRole('button', { name: 'アイテムを選ぶ' }));
    expect(await screen.findByRole('checkbox', { name: /白シャツ/ })).toBeDisabled();
    await u.click(screen.getByRole('button', { name: '決定' }));
    await u.click(screen.getByRole('button', { name: '提案する' }));
    expect(await sent('POST', '/suggestions/store')[0]!.json()).toMatchObject({
      wanted_item_ids: [1],
      avoided_item_ids: [],
    });
  });
});

describe('日付の切り替わり', () => {
  it('条件の画面を開いたまま日付が変わったら、新しい日付で提案する', async () => {
    vi.setSystemTime(new Date('2026-12-27T14:59:30Z'));
    const { sent } = renderSuggestion({ 'GET /jobs/job-1': completed(setFor('2026-12-28')) });
    const u = user();
    await screen.findByDisplayValue('東京都');
    // 日本時間の 0 時を過ぎ、日付の確認が走るまで進める
    await act(() => vi.advanceTimersByTimeAsync(61_000));
    await u.click(screen.getByRole('button', { name: '提案する' }));
    expect(await sent('POST', '/suggestions/store')[0]!.json()).toMatchObject({ target_date: '2026-12-28' });
  });
});

describe('提案結果', () => {
  it('案を切り替え、候補から差し替えて、提案に戻せる', async () => {
    renderSuggestion({ 'GET /jobs/job-1': completed(setFor(today())) });
    const u = await suggest();
    const outfit = screen.getByLabelText('コーディネート');
    expect(within(outfit).getByText('白シャツ')).toBeInTheDocument();
    expect(screen.getByText('朝晩は冷えるため、コートを合わせました。')).toBeInTheDocument();

    const tops = screen.getByRole('region', { name: 'トップスの候補' });
    await u.click(within(tops).getByRole('button', { name: 'ニット' }));
    expect(within(outfit).getByText('ニット')).toBeInTheDocument();
    expect(within(outfit).queryByText('白シャツ')).not.toBeInTheDocument();
    expect(screen.getByText('入れ替えあり')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: '提案に戻す' }));
    expect(within(outfit).getByText('白シャツ')).toBeInTheDocument();

    await u.click(screen.getByRole('tab', { name: '案 2' }));
    expect(screen.getByText('暖かいニットで。')).toBeInTheDocument();
  });

  it('重ね着で同じカテゴリーが複数あっても、入れ替えるのは 1 つだけ', async () => {
    const PARKA = item(5, 'パーカー', 'tops');
    const layered = {
      outfits: [{ items: [SHIRT, KNIT, DENIM], reason: '重ね着にしました。' }],
      candidates: [{ category: 'tops', items: [SHIRT, KNIT, PARKA] }],
    };
    const { sent } = renderSuggestion({
      'GET /jobs/job-1': completed(setFor(today(), layered)),
      'POST /wear-records/store': () => json(200, { id: 1 }),
    });
    const u = await suggest();
    await u.click(
      within(screen.getByRole('region', { name: 'トップスの候補' })).getByRole('button', { name: 'パーカー' }),
    );
    const outfit = screen.getByLabelText('コーディネート');
    expect(within(outfit).getByText('パーカー')).toBeInTheDocument();
    expect(within(outfit).getByText('ニット')).toBeInTheDocument();
    expect(within(outfit).queryByText('白シャツ')).not.toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'この服装を着用履歴に登録' }));
    await u.click(screen.getByRole('button', { name: '登録する' }));
    await screen.findByRole('heading', { name: '着用履歴に登録しました' });
    expect(await sent('POST', '/wear-records/store')[0]!.json()).toMatchObject({ item_ids: [5, 4, 2] });
  });

  it('アイテムを指定して変える再提案を送り、結果を出す。元の提案に戻せる', async () => {
    const regenerated = {
      ...SUGGESTION,
      outfits: [{ items: [KNIT, DENIM, COAT], reason: 'トップスをニットに変えました。' }, SUGGESTION.outfits[1]!],
    };
    let reverted = false;
    const { sent } = renderSuggestion({
      'GET /jobs/job-1': completed(setFor(today())),
      'GET /jobs/job-2': completed(setFor(today(), regenerated)),
      'PATCH /suggestions/revert': () => {
        reverted = true;
        return json(200, { message: 'ok' });
      },
      'GET /suggestions/current': () => (reverted ? json(200, setFor(today())) : json(404, { message: 'not_found' })),
    });
    const u = await suggest();
    await u.click(screen.getByRole('button', { name: 'アイテムを指定して変える' }));
    const dialog = screen.getByRole('dialog', { name: '変えるアイテム' });
    await u.click(within(dialog).getByRole('checkbox', { name: /白シャツ/ }));
    await u.click(within(dialog).getByRole('button', { name: '再提案する' }));
    await poll();
    expect(await screen.findByText('トップスをニットに変えました。')).toBeInTheDocument();
    expect(await sent('POST', '/suggestion-regenerations/store')[0]!.json()).toEqual({
      pattern: 'change_items',
      outfit_index: 0,
      item_ids: [1],
    });

    await u.click(screen.getByRole('button', { name: '元の提案に戻す' }));
    await u.click(within(screen.getByRole('dialog', { name: '元の提案に戻す' })).getByRole('button', { name: '戻す' }));
    expect(await screen.findByText('朝晩は冷えるため、コートを合わせました。')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '元の提案に戻す' })).not.toBeInTheDocument();
  });

  it('カテゴリーの候補を出し直す（手動の差し替えは残す）', async () => {
    const DOWN = item(6, 'ダウン', 'outer');
    const refreshed = {
      ...SUGGESTION,
      candidates: [SUGGESTION.candidates[0]!, { category: 'outer', items: [COAT, DOWN] }],
    };
    const { sent } = renderSuggestion({
      'GET /jobs/job-1': completed(setFor(today())),
      'GET /jobs/job-2': completed(setFor(today(), refreshed)),
    });
    const u = await suggest();
    await u.click(
      within(screen.getByRole('region', { name: 'トップスの候補' })).getByRole('button', { name: 'ニット' }),
    );
    await u.click(screen.getByRole('button', { name: 'アウターの候補を出し直す' }));
    await poll();
    const outer = screen.getByRole('region', { name: 'アウターの候補' });
    expect(await within(outer).findByRole('button', { name: 'ダウン' })).toBeInTheDocument();
    expect(within(screen.getByLabelText('コーディネート')).getByText('ニット')).toBeInTheDocument();
    expect(await sent('POST', '/suggestion-regenerations/store')[0]!.json()).toEqual({
      pattern: 'category',
      category: 'outer',
    });
  });

  it('提案結果がなくなっていたら、条件の入力からやり直す', async () => {
    renderSuggestion({
      'GET /jobs/job-1': completed(setFor(today())),
      'POST /suggestion-regenerations/store': () => json(404, { message: 'not_found' }),
    });
    const u = await suggest();
    await u.click(screen.getByRole('button', { name: 'コーディネート全体を変える' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('もう一度提案してください');
    expect(screen.getByRole('heading', { name: 'コーディネート提案' })).toBeInTheDocument();
  });

  it('提案に失敗したら、もう一度提案できる', async () => {
    let calls = 0;
    const { sent } = renderSuggestion({
      'GET /jobs/job-1': () =>
        ++calls === 1
          ? json(200, { job_id: 'job-1', type: 'suggestion', status: 'failed', message: 'suggestion_failed' })
          : completed(setFor(today()))(),
    });
    const u = user();
    await screen.findByDisplayValue('東京都');
    await u.click(screen.getByRole('button', { name: '提案する' }));
    await poll();
    expect(await screen.findByRole('alert')).toHaveTextContent('コーディネートを提案できませんでした');
    await u.click(screen.getByRole('button', { name: 'もう一度提案する' }));
    await poll();
    expect(await screen.findByRole('heading', { name: '提案結果' })).toBeInTheDocument();
    // 再実行では、提案を登録し直す
    expect(sent('POST', '/suggestions/store')).toHaveLength(2);
  });

  it('ジョブの問い合わせに応答がなくても、上限の時間で打ち切って再実行できるようにする', async () => {
    renderSuggestion({
      // 応答を返さない（打ち切られたら失敗する）
      'GET /jobs/job-1': (request) =>
        new Promise<Response>((_, reject) =>
          request.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))),
        ),
    });
    const u = user();
    await screen.findByDisplayValue('東京都');
    await u.click(screen.getByRole('button', { name: '提案する' }));
    await act(() => vi.advanceTimersByTimeAsync(POLL_TIMEOUT_MS + POLL_INTERVAL_MS));
    expect(await screen.findByRole('alert')).toHaveTextContent('処理に時間がかかっています');
    expect(screen.getByRole('button', { name: 'もう一度提案する' })).toBeInTheDocument();
  });

  it('明日の提案は、着用履歴に登録できない', async () => {
    renderSuggestion({ 'GET /jobs/job-1': completed(setFor(tomorrow())) });
    await suggest();
    expect(screen.getByRole('button', { name: 'この服装を着用履歴に登録' })).toBeDisabled();
    expect(screen.getByText('明日の服装は、明日になってから着用履歴に登録できます。')).toBeInTheDocument();
  });
});

describe('着用履歴の登録', () => {
  it('差し替えた服装と評価を、冪等キーを付けて登録する（通信が切れたら同じキーで送り直す）', async () => {
    let calls = 0;
    const { sent } = renderSuggestion({
      'GET /jobs/job-1': completed(setFor(today())),
      'POST /wear-records/store': () => {
        if (++calls === 1) throw new TypeError('network');
        return json(200, { id: 1 });
      },
    });
    const u = await suggest();
    await u.click(
      within(screen.getByRole('region', { name: 'トップスの候補' })).getByRole('button', { name: 'ニット' }),
    );
    await u.click(screen.getByRole('button', { name: 'この服装を着用履歴に登録' }));
    await u.click(screen.getByRole('radio', { name: 'ちょうど良かった' }));
    await u.click(screen.getByRole('radio', { name: '星 4' }));
    await u.type(screen.getByLabelText(/メモ/), '快適');
    await u.click(screen.getByRole('button', { name: '登録する' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('通信できませんでした');
    await u.click(screen.getByRole('button', { name: '登録する' }));
    expect(await screen.findByRole('heading', { name: '着用履歴に登録しました' })).toHaveFocus();

    const [first, second] = sent('POST', '/wear-records/store');
    expect(first!.headers.get('Idempotency-Key')).toBe(second!.headers.get('Idempotency-Key'));
    expect(await second!.json()).toEqual({
      worn_on: today(),
      region: 'tokyo',
      scene: 'work',
      item_ids: [4, 2, 3],
      feeling: 'comfortable',
      satisfaction: 4,
      memo: '快適',
    });
  });

  it('結果が分からないまま戻って開き直しても、同じ服装なら入力と冪等キーを残す', async () => {
    let calls = 0;
    const { sent } = renderSuggestion({
      'GET /jobs/job-1': completed(setFor(today())),
      'POST /wear-records/store': () => {
        if (++calls === 1) throw new TypeError('network');
        return json(200, { id: 1 });
      },
    });
    const u = await suggest();
    await u.click(screen.getByRole('button', { name: 'この服装を着用履歴に登録' }));
    await u.click(screen.getByRole('radio', { name: '星 3' }));
    await u.click(screen.getByRole('button', { name: '登録する' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('通信できませんでした');
    await u.click(screen.getByRole('button', { name: '前の画面へ戻る' }));
    await u.click(screen.getByRole('button', { name: 'この服装を着用履歴に登録' }));
    expect(screen.getByRole('radio', { name: '星 3' })).toBeChecked();
    await u.click(screen.getByRole('button', { name: '登録する' }));
    await screen.findByRole('heading', { name: '着用履歴に登録しました' });
    const [first, second] = sent('POST', '/wear-records/store');
    expect(first!.headers.get('Idempotency-Key')).toBe(second!.headers.get('Idempotency-Key'));
  });

  it('選択中の星をもう一度押すと、満足度を未入力に戻す', async () => {
    renderSuggestion({ 'GET /jobs/job-1': completed(setFor(today())) });
    const u = await suggest();
    await u.click(screen.getByRole('button', { name: 'この服装を着用履歴に登録' }));
    await u.click(screen.getByRole('radio', { name: '星 2' }));
    expect(screen.getByRole('radio', { name: '星 2' })).toBeChecked();
    await u.click(screen.getByRole('radio', { name: '星 2' }));
    expect(screen.getByRole('radio', { name: '星 2' })).not.toBeChecked();
  });
});

describe('前回の提案結果', () => {
  it('提案し直したら、条件に戻ったときに開けるのは新しい結果', async () => {
    const old = setFor(today(), { ...SUGGESTION, outfits: [{ items: [SHIRT], reason: '前回の理由' }] });
    renderSuggestion({
      'GET /suggestions/current': () => json(200, old),
      'GET /jobs/job-1': completed(setFor(today())),
    });
    expect(await screen.findByRole('button', { name: '前回の提案結果を見る' })).toBeInTheDocument();
    const u = await suggest();
    await u.click(screen.getByRole('button', { name: '条件を変更する' }));
    await u.click(screen.getByRole('button', { name: '前回の提案結果を見る' }));
    expect(screen.getByText('朝晩は冷えるため、コートを合わせました。')).toBeInTheDocument();
    expect(screen.queryByText('前回の理由')).not.toBeInTheDocument();
  });
});
