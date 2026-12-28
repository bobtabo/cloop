/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMemoryTokenStore, jobErrorMessages } from '@cloop/api';
import { addDays, today } from '@cloop/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useEffect, useState } from 'react';

import { ToastProvider } from '@/shared/components';

import { AuthSessionProvider } from '../../../src/features/auth/hooks/AuthSessionProvider';
import { SuggestionConditionScreen } from '../../../src/features/outfit/components/SuggestionConditionScreen';
import { SuggestionProgressScreen } from '../../../src/features/outfit/components/SuggestionProgressScreen';
import { SuggestionProposalScreen } from '../../../src/features/outfit/components/SuggestionProposalScreen';
import { SuggestionResultScreen } from '../../../src/features/outfit/components/SuggestionResultScreen';
import { WearRecordFormScreen } from '../../../src/features/outfit/components/WearRecordFormScreen';
import { SUGGESTION_GONE, SuggestionFlowProvider } from '../../../src/features/outfit/hooks/useSuggestionFlow';
import { BASE, fakeFetch, json, type Handler } from '../../helpers/api';

// 画面の切り替えを、テストの中の小さなスタックで行う
const mockNavigation: { stack: string[]; set: ((stack: string[]) => void) | null } = { stack: [], set: null };
const mockGo = (stack: string[]) => {
  mockNavigation.stack = stack;
  mockNavigation.set?.(stack);
};
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<{ useEffect: (effect: () => void, deps: unknown[]) => void }>('react');
  return {
    router: {
      push: jest.fn((href: string) => mockGo([...mockNavigation.stack, href])),
      replace: jest.fn((href: string) => mockGo([...mockNavigation.stack.slice(0, -1), href])),
      back: jest.fn(() => mockGo(mockNavigation.stack.slice(0, -1))),
      dismissTo: jest.fn((href: string) => {
        const index = mockNavigation.stack.lastIndexOf(href);
        mockGo(index >= 0 ? mockNavigation.stack.slice(0, index + 1) : [href]);
      }),
    },
    useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
  };
});
jest.mock('@/shared/hooks/useOnline', () => ({ useOnline: () => true }));
jest.mock('@/shared/hooks/useAppActive', () => ({ useAppActive: () => undefined }));
// ジョブの問い合わせは待たずに行う
jest.mock('@/shared/api/waitForJob', () => {
  const actual = jest.requireActual<{ waitForJob: (...args: unknown[]) => unknown }>(
    '../../../src/shared/api/waitForJob',
  );
  return {
    ...actual,
    waitForJob: (api: unknown, jobId: unknown, active: unknown, message: unknown) =>
      actual.waitForJob(api, jobId, active, message, 0),
  };
});

const SCREENS: Record<string, () => React.JSX.Element> = {
  '/suggest': () => <SuggestionConditionScreen />,
  '/suggest/analyzing': () => <SuggestionProgressScreen />,
  '/suggest/proposal': () => <SuggestionProposalScreen />,
  '/suggest/result': () => <SuggestionResultScreen />,
  '/suggest/record': () => <WearRecordFormScreen />,
  '/home': () => <></>,
};

/**
 * スタックの一番上の画面を出します。
 *
 * @returns 描画する要素
 */
function Flow() {
  const [stack, setStack] = useState<string[]>(mockNavigation.stack);
  useEffect(() => {
    mockNavigation.set = setStack;
  }, []);
  return SCREENS[stack.at(-1) ?? '/suggest']?.() ?? null;
}

const item = (id: number, name: string, category: string) => ({ id, name, category, image_url: null });
const KNIT = item(1, 'ニット', 'tops');
const SHIRT = item(2, 'シャツ', 'tops');
const DENIM = item(3, 'デニム', 'bottoms');
const COAT = item(4, 'コート', 'outer');

const FIRST = {
  outfits: [
    { items: [KNIT, DENIM], reason: 'ニットで暖かく過ごせます。' },
    { items: [SHIRT, DENIM], reason: 'シャツで爽やかに。' },
  ],
  candidates: [{ category: 'tops', items: [KNIT, SHIRT] }],
};
const AGAIN = { outfits: [{ items: [SHIRT, COAT], reason: 'コートを重ねて寒さに備えます。' }], candidates: [] };

const setOf = (latest: unknown, targetDate = today()) => ({
  condition: { target_date: targetDate, region: 'tokyo', scene: null, wanted_item_ids: [], avoided_item_ids: [] },
  weather: { region: 'tokyo', date: targetDate },
  initial: FIRST,
  latest,
});

const job = (result: unknown) => () => json(200, { job_id: 'job-1', type: 'suggestion', status: 'completed', result });

/**
 * 提案の流れを、偽物の API につないで描画します。
 *
 * @param routes - API の応答（既定の応答を置き換える）
 * @returns 送ったリクエスト
 */
async function renderFlow(routes: Record<string, Handler> = {}) {
  mockNavigation.stack = ['/home', '/suggest'];
  const api = fakeFetch({
    'GET /auth/me': () => json(200, { login_provider: 'google', avatar_url: null }),
    'GET /settings': () => json(200, { region: 'tokyo', temperature_tendency: 'normal', lifestyle: null, version: 1 }),
    'GET /suggestions/current': () => json(404, { message: 'not_found' }),
    'POST /suggestions/store': () => json(202, { job_id: 'job-1', status: 'queued' }),
    'GET /jobs/job-1': job(setOf(FIRST)),
    'POST /wear-records/store': () => json(200, { id: 1 }),
    ...routes,
  });
  await render(
    <AuthSessionProvider
      baseUrl={BASE}
      fetch={api.fetch}
      tokenStore={createMemoryTokenStore({ userId: 1, accessToken: 'jwt-1' })}
    >
      <ToastProvider>
        <SuggestionFlowProvider>
          <Flow />
        </SuggestionFlowProvider>
      </ToastProvider>
    </AuthSessionProvider>,
  );
  // 活動地域の既定値（利用設定）を読み込むまで待つ
  await screen.findByRole('button', { name: '活動地域：東京都' });
  return api;
}

/** 提案を受けて、提案の画面まで進めます。 */
async function suggest() {
  await fireEvent.press(screen.getByRole('button', { name: '提案する' }));
  expect(await screen.findByText('ニットで暖かく過ごせます。')).toBeOnTheScreen();
}

describe('コーディネート提案', () => {
  it('条件を送って提案を受け、候補で入れ替えて着用履歴に登録する', async () => {
    const api = await renderFlow();
    await suggest();
    expect(await api.sent('POST', '/suggestions/store')[0]!.json()).toEqual({
      target_date: today(),
      region: 'tokyo',
      scene: null,
      wanted_item_ids: [],
      avoided_item_ids: [],
    });

    // 候補のシャツに入れ替える
    await fireEvent.press(screen.getByRole('checkbox', { name: 'トップス：シャツ' }));
    expect(screen.getByText('入れ替えあり')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'この組み合わせにする（2点）' }));

    // 提案結果から、評価を付けて登録する
    expect(await screen.findByText('（AI の提案の理由）ニットで暖かく過ごせます。')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'この服装で着用履歴に登録' }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'ちょうど良かった' }));
    await fireEvent.changeText(screen.getByLabelText('メモ'), '  ちょうど良い  ');
    await fireEvent.press(screen.getByRole('button', { name: '登録する' }));
    await waitFor(() => expect(mockNavigation.stack).toEqual(['/home']));
    const [record] = api.sent('POST', '/wear-records/store');
    expect(record!.headers.get('Idempotency-Key')).toBeTruthy();
    expect(await record!.json()).toEqual({
      worn_on: today(),
      region: 'tokyo',
      scene: null,
      item_ids: [2, 3],
      feeling: 'comfortable',
      satisfaction: null,
      memo: 'ちょうど良い',
    });
  });

  it('活動地域が未設定なら、提案の前に選んでもらう', async () => {
    const api = fakeFetch({
      'GET /auth/me': () => json(200, { login_provider: 'google', avatar_url: null }),
      'GET /settings': () => json(200, { region: null, temperature_tendency: 'normal', lifestyle: null, version: 1 }),
    });
    mockNavigation.stack = ['/suggest'];
    await render(
      <AuthSessionProvider
        baseUrl={BASE}
        fetch={api.fetch}
        tokenStore={createMemoryTokenStore({ userId: 1, accessToken: 'jwt-1' })}
      >
        <SuggestionFlowProvider>
          <Flow />
        </SuggestionFlowProvider>
      </AuthSessionProvider>,
    );
    await waitFor(() => expect(api.sent('GET', '/settings')).toHaveLength(1));
    await fireEvent.press(screen.getByRole('button', { name: '提案する' }));
    expect(screen.getByRole('header', { name: '活動地域' })).toBeOnTheScreen();
    expect(api.sent('POST', '/suggestions/store')).toHaveLength(0);
    await fireEvent.press(screen.getByRole('radio', { name: '大阪府' }));
    expect(screen.getByRole('button', { name: '活動地域：大阪府' })).toBeOnTheScreen();
  });

  it('着用したい・避けたいアイテムを、クローゼットから選んで送る', async () => {
    const api = await renderFlow({
      'GET /items': () =>
        json(200, {
          items: [KNIT, SHIRT, DENIM].map((value) => ({ ...value, is_favorite: false })),
          next_cursor: null,
        }),
    });
    await fireEvent.press(screen.getByRole('button', { name: '着用したいアイテムを追加' }));
    await fireEvent.press(await screen.findByRole('checkbox', { name: 'ニット、トップス' }));
    await fireEvent.press(screen.getByRole('button', { name: '決定' }));
    await fireEvent.press(screen.getByRole('button', { name: '避けたいアイテムを追加' }));
    // 着用したいほうで選んだものは選べない
    expect(await screen.findByRole('checkbox', { name: 'ニット、トップス（もう一方で選んでいます）' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'デニム、ボトムス' }));
    await fireEvent.press(screen.getByRole('button', { name: '決定' }));
    await suggest();
    expect(await api.sent('POST', '/suggestions/store')[0]!.json()).toMatchObject({
      wanted_item_ids: [1],
      avoided_item_ids: [3],
    });
  });

  it('提案に失敗したら、再試行できる', async () => {
    let failed = true;
    await renderFlow({
      'GET /jobs/job-1': () =>
        failed
          ? json(200, { job_id: 'job-1', type: 'suggestion', status: 'failed', error: { code: 'suggestion_failed' } })
          : job(setOf(FIRST))(),
    });
    await fireEvent.press(screen.getByRole('button', { name: '提案する' }));
    expect(await screen.findByText(jobErrorMessages.suggestion_failed)).toBeOnTheScreen();
    failed = false;
    await fireEvent.press(screen.getByRole('button', { name: '再試行' }));
    expect(await screen.findByText('ニットで暖かく過ごせます。')).toBeOnTheScreen();
  });

  it('全体を再提案し、元の提案に戻せる', async () => {
    let reverted = false;
    const api = await renderFlow({
      'POST /suggestion-regenerations/store': () => json(202, { job_id: 'job-2', status: 'queued' }),
      'GET /jobs/job-2': () =>
        json(200, { job_id: 'job-2', type: 'suggestion', status: 'completed', result: setOf(AGAIN) }),
      'PATCH /suggestions/revert': () => {
        reverted = true;
        return json(200, { message: 'SUCCESS' });
      },
      'GET /suggestions/current': () => (reverted ? json(200, setOf(FIRST)) : json(404, { message: 'not_found' })),
    });
    await suggest();
    await fireEvent.press(screen.getByRole('button', { name: 'この組み合わせにする（2点）' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'コーディネート全体を変更' }));
    expect(await screen.findByText('コートを重ねて寒さに備えます。')).toBeOnTheScreen();
    expect(await api.sent('POST', '/suggestion-regenerations/store')[0]!.json()).toEqual({ pattern: 'all' });

    await fireEvent.press(screen.getByRole('button', { name: /元の提案に戻す/ }));
    expect(await screen.findByText('ニットで暖かく過ごせます。')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /元の提案に戻す/ })).not.toBeOnTheScreen();
  });

  it('アイテムを指定して変えるときは、案の番号と AI が提案したアイテムを送る', async () => {
    const api = await renderFlow({
      'POST /suggestion-regenerations/store': () => json(202, { job_id: 'job-2', status: 'queued' }),
      'GET /jobs/job-2': () =>
        json(200, { job_id: 'job-2', type: 'suggestion', status: 'completed', result: setOf(AGAIN) }),
    });
    await suggest();
    await fireEvent.press(screen.getByRole('button', { name: '提案 2枚目' }));
    await fireEvent.press(screen.getByRole('button', { name: 'この組み合わせにする（2点）' }));
    await fireEvent.press(await screen.findByRole('button', { name: /特定のアイテムを変更/ }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'シャツ、トップス' }));
    await fireEvent.press(screen.getByRole('button', { name: '再提案する' }));
    await waitFor(() => expect(api.sent('POST', '/suggestion-regenerations/store')).toHaveLength(1));
    expect(await api.sent('POST', '/suggestion-regenerations/store')[0]!.json()).toEqual({
      pattern: 'change_items',
      outfit_index: 1,
      item_ids: [2],
    });
  });

  it('提案結果がなくなっていたら、条件の入力に戻って案内する', async () => {
    await renderFlow({ 'POST /suggestion-regenerations/store': () => json(404, { message: 'not_found' }) });
    await suggest();
    await fireEvent.press(screen.getByRole('button', { name: 'この組み合わせにする（2点）' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'コーディネート全体を変更' }));
    expect(await screen.findByText(SUGGESTION_GONE)).toBeOnTheScreen();
    expect(mockNavigation.stack).toEqual(['/home', '/suggest']);
  });

  it('明日の提案は、明日になるまで着用履歴に登録できない', async () => {
    await renderFlow({ 'GET /jobs/job-1': job(setOf(FIRST, addDays(today(), 1))) });
    await fireEvent.press(screen.getByRole('radio', { name: /明日/ }));
    await suggest();
    await fireEvent.press(screen.getByRole('button', { name: 'この組み合わせにする（2点）' }));
    expect(await screen.findByRole('button', { name: 'この服装で着用履歴に登録' })).toBeDisabled();
    expect(screen.getByText('明日の服装は、明日になってから着用履歴に登録できます。')).toBeOnTheScreen();
  });

  it('結果が分からない登録は、同じ冪等キーで送り直す', async () => {
    let fail = true;
    const api = await renderFlow({
      'POST /wear-records/store': () => {
        if (fail) throw new TypeError('Network request failed');
        return json(200, { id: 1 });
      },
    });
    await suggest();
    await fireEvent.press(screen.getByRole('button', { name: 'この組み合わせにする（2点）' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'この服装で着用履歴に登録' }));
    await fireEvent.press(await screen.findByRole('button', { name: '登録する' }));
    expect(await screen.findByRole('alert')).toBeOnTheScreen();
    fail = false;
    await fireEvent.press(screen.getByRole('button', { name: '登録する' }));
    await waitFor(() => expect(mockNavigation.stack).toEqual(['/home']));
    const [first, second] = api.sent('POST', '/wear-records/store');
    expect(second!.headers.get('Idempotency-Key')).toBe(first!.headers.get('Idempotency-Key'));
  });

  it('条件に戻って提案し直したら、前の提案ではなく新しい提案を出す', async () => {
    let round = 0;
    const api = await renderFlow({
      'POST /suggestions/store': () => json(202, { job_id: `job-${++round}`, status: 'queued' }),
      'GET /jobs/job-1': job(setOf(FIRST)),
      'GET /jobs/job-2': job(setOf(AGAIN)),
    });
    await suggest();
    await fireEvent.press(screen.getByRole('button', { name: '戻る' }));
    await fireEvent.press(await screen.findByRole('button', { name: '提案する' }));
    expect(await screen.findByText('コートを重ねて寒さに備えます。')).toBeOnTheScreen();
    expect(api.sent('POST', '/suggestions/store')).toHaveLength(2);
  });

  it('クローゼットにアイテムが無ければ、登録を案内する', async () => {
    const api = fakeFetch({
      'GET /auth/me': () => json(200, { login_provider: 'google', avatar_url: null }),
      'GET /items': () => json(200, { items: [], next_cursor: null }),
    });
    mockNavigation.stack = ['/suggest'];
    await render(
      <AuthSessionProvider
        baseUrl={BASE}
        fetch={api.fetch}
        tokenStore={createMemoryTokenStore({ userId: 1, accessToken: 'jwt-1' })}
      >
        <SuggestionFlowProvider>
          <Flow />
        </SuggestionFlowProvider>
      </AuthSessionProvider>,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'アイテムを登録' }));
    expect(mockNavigation.stack.at(-1)).toBe('/items/new');
  });

  it('前回の提案結果の続きを見られる', async () => {
    await renderFlow({ 'GET /suggestions/current': () => json(200, setOf(AGAIN)) });
    await fireEvent.press(await screen.findByRole('button', { name: '前回の提案結果を見る' }));
    expect(await screen.findByText('コートを重ねて寒さに備えます。')).toBeOnTheScreen();
  });
});
