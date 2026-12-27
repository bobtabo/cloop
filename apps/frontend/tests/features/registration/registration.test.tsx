/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '@/shared/components';

import { AuthProvider } from '../../../src/features/auth/hooks/AuthProvider';
import { RegistrationScreen } from '../../../src/features/registration/components/RegistrationScreen';
import { POLL_INTERVAL_MS, POLL_TIMEOUT_MS } from '../../../src/features/registration/hooks/useRegistration';
import { BASE, fakeFetch, type Handler, json } from '../../helpers/api';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }), usePathname: () => '/closet/new' }));
const jpeg = vi.hoisted(() => ({ toJpeg: vi.fn() }));
vi.mock('../../../src/features/registration/lib/jpeg', () => jpeg);
const upload = vi.hoisted(() => ({ uploadImage: vi.fn() }));
vi.mock('../../../src/features/registration/lib/upload', () => upload);

const ME = { login_provider: 'google', avatar_url: null };

const DETECTED = [
  {
    name: 'ブルーのニット',
    category: 'tops',
    color: 'blue',
    thickness: 'thick',
    image_keys: ['uploads/1/a.jpg'],
    image_urls: ['https://images.test/a.jpg'],
  },
  {
    name: 'デニム',
    category: 'bottoms',
    color: 'navy',
    image_keys: ['uploads/1/b.jpg'],
    image_urls: ['https://images.test/b.jpg'],
  },
];

const uploadsFor = (request: Request) =>
  request
    .clone()
    .json()
    .then((body: { files: unknown[] }) =>
      json(200, {
        data: body.files.map((_, index) => ({
          image_key: `uploads/1/${index}.jpg`,
          url: 'https://storage.test/upload',
          fields: { key: `uploads/1/${index}.jpg`, Policy: 'policy' },
          expires_at: '2026-12-27T00:05:00Z',
        })),
      }),
    );

/** 完了までに何回「処理中」を返すかを決めた、ジョブの問い合わせ。 */
function jobAfter(polls: number, done: () => Response): Handler {
  let calls = 0;
  return () => (++calls > polls ? done() : json(200, { job_id: 'job-1', type: 'item_analysis', status: 'processing' }));
}

function renderRegistration(routes: Record<string, Handler>) {
  const { fetch, requests } = fakeFetch({
    'GET /auth/me': () => json(200, ME),
    'POST /uploads/store': uploadsFor,
    'POST /item-analyses/store': () => json(202, { job_id: 'job-1', status: 'queued' }),
    ...routes,
  });
  render(
    <AuthProvider baseUrl={BASE} fetch={fetch}>
      <ToastProvider>
        <RegistrationScreen />
      </ToastProvider>
    </AuthProvider>,
  );
  const sent = (method: string, path: string) =>
    requests.filter((request) => request.method === method && new URL(request.url).pathname.endsWith(path));
  return { sent };
}

const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const image = (name: string) => new File(['x'], name, { type: 'image/png' });

/** 画像を選んで、解析を始める。 */
async function selectAndAnalyze(files: File[] = [image('a.png')]) {
  const u = user();
  await u.upload(screen.getByLabelText('画像を選択'), files);
  await u.click(screen.getByRole('button', { name: '解析する' }));
  return u;
}

/** 問い合わせの間隔ぶん時間を進める。 */
const poll = (times = 1) => act(() => vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * times));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  let count = 0;
  URL.createObjectURL = vi.fn(() => `blob:preview-${++count}`);
  URL.revokeObjectURL = vi.fn();
  jpeg.toJpeg.mockImplementation(async () => new Blob(['jpeg'], { type: 'image/jpeg' }));
  upload.uploadImage.mockResolvedValue(true);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('画像の選択', () => {
  it('撮り方を案内し、選んだ画像を確認できる（外すこともできる）', async () => {
    renderRegistration({});
    expect(screen.getByText('服だけが写った写真がおすすめです。')).toBeInTheDocument();
    expect(screen.getByLabelText('画像を選択')).toHaveAttribute('accept', 'image/*');
    const u = user();
    await u.upload(screen.getByLabelText('画像を選択'), [image('a.png'), image('b.png')]);
    expect(screen.getByRole('heading', { name: '画像の確認' })).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: '選んだ画像' })).getAllByRole('img')).toHaveLength(2);
    await u.click(screen.getByRole('button', { name: '1 枚目の画像を外す' }));
    expect(within(screen.getByRole('list', { name: '選んだ画像' })).getAllByRole('img')).toHaveLength(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1');
  });

  it('11 枚以上は選ばず、その旨を出す', async () => {
    renderRegistration({});
    await user().upload(
      screen.getByLabelText('画像を選択'),
      Array.from({ length: 12 }, (_, index) => image(`${index}.png`)),
    );
    expect(within(screen.getByRole('list', { name: '選んだ画像' })).getAllByRole('img')).toHaveLength(10);
    expect(screen.getByRole('alert')).toHaveTextContent('10 枚まで');
  });
});

describe('解析から登録まで', () => {
  it('JPEG にして送り、解析が終わったら選んで、確認・編集して一括登録する', async () => {
    const { sent } = renderRegistration({
      'GET /jobs/job-1': jobAfter(1, () =>
        json(200, {
          job_id: 'job-1',
          type: 'item_analysis',
          status: 'completed',
          result: { detected_items: DETECTED },
        }),
      ),
      'POST /items/store': () => json(200, { data: [{ id: 1 }] }),
    });
    const u = await selectAndAnalyze([image('a.png'), image('b.png')]);

    expect(await screen.findByRole('heading', { name: 'AI が解析しています' })).toBeInTheDocument();
    await waitFor(() => expect(sent('POST', '/item-analyses/store')).toHaveLength(1));
    expect(jpeg.toJpeg).toHaveBeenCalledTimes(2);
    expect(await sent('POST', '/uploads/store')[0]!.json()).toEqual({
      files: [{ content_type: 'image/jpeg' }, { content_type: 'image/jpeg' }],
    });
    expect(upload.uploadImage).toHaveBeenCalledTimes(2);
    expect(await sent('POST', '/item-analyses/store')[0]!.json()).toEqual({
      image_keys: ['uploads/1/0.jpg', 'uploads/1/1.jpg'],
    });

    await poll(2);
    expect(await screen.findByRole('heading', { name: '登録するアイテムの選択' })).toBeInTheDocument();
    // はじめはすべて選んだ状態。デニムを外す
    await u.click(screen.getByRole('checkbox', { name: /デニム/ }));
    await u.click(screen.getByRole('button', { name: '1 件の情報を確認する' }));

    expect(screen.getByRole('heading', { name: '情報の確認・編集' })).toBeInTheDocument();
    const name = screen.getByLabelText(/アイテム名/);
    expect(name).toHaveValue('ブルーのニット');
    await u.clear(name);
    await u.type(name, '紺のニット');
    await u.click(screen.getByRole('button', { name: '1 件を登録する' }));

    expect(await screen.findByRole('heading', { name: '1 件のアイテムを登録しました' })).toBeInTheDocument();
    const store = sent('POST', '/items/store')[0]!;
    expect(store.headers.get('Idempotency-Key')).toBeTruthy();
    expect(await store.json()).toEqual({
      items: [
        expect.objectContaining({
          name: '紺のニット',
          category: 'tops',
          color: 'blue',
          thickness: 'thick',
          brand: null,
          image_keys: ['uploads/1/a.jpg'],
        }),
      ],
    });
  });

  it('解析に失敗したら、送った画像のまま再実行できる', async () => {
    let failed = false;
    const { sent } = renderRegistration({
      'GET /jobs/job-1': () => {
        if (!failed) {
          failed = true;
          return json(200, { job_id: 'job-1', type: 'item_analysis', status: 'failed', message: 'analysis_failed' });
        }
        return json(200, {
          job_id: 'job-1',
          type: 'item_analysis',
          status: 'completed',
          result: { detected_items: DETECTED },
        });
      },
    });
    const u = await selectAndAnalyze();
    await poll();
    expect(await screen.findByRole('alert')).toHaveTextContent('画像を解析できませんでした');
    await u.click(screen.getByRole('button', { name: 'もう一度解析する' }));
    await poll();
    expect(await screen.findByRole('heading', { name: '登録するアイテムの選択' })).toBeInTheDocument();
    // 画像は送り直さない
    expect(sent('POST', '/uploads/store')).toHaveLength(1);
    expect(sent('POST', '/item-analyses/store')).toHaveLength(2);
  });

  it('服を検出できなければ、選び直しを案内する', async () => {
    renderRegistration({
      'GET /jobs/job-1': () =>
        json(200, { job_id: 'job-1', type: 'item_analysis', status: 'completed', result: { detected_items: [] } }),
    });
    const u = await selectAndAnalyze();
    await poll();
    expect(await screen.findByRole('alert')).toHaveTextContent('服を検出できませんでした');
    await u.click(screen.getByRole('button', { name: '画像を選び直す' }));
    expect(screen.getByRole('heading', { name: 'アイテム登録' })).toBeInTheDocument();
  });

  it('画像を読み込めなければ、選び直しを案内する（解析は始めない）', async () => {
    jpeg.toJpeg.mockRejectedValue(new Error('decode'));
    const { sent } = renderRegistration({});
    await selectAndAnalyze();
    expect(await screen.findByRole('alert')).toHaveTextContent('画像を読み込めませんでした');
    expect(screen.queryByRole('button', { name: 'もう一度解析する' })).not.toBeInTheDocument();
    expect(sent('POST', '/uploads/store')).toHaveLength(0);
  });

  it('形式が正しくなければ、送らずに項目の下にエラーを出す', async () => {
    const { sent } = renderRegistration({
      'GET /jobs/job-1': () =>
        json(200, {
          job_id: 'job-1',
          type: 'item_analysis',
          status: 'completed',
          result: { detected_items: DETECTED },
        }),
    });
    const u = await selectAndAnalyze();
    await poll();
    await u.click(await screen.findByRole('button', { name: '2 件の情報を確認する' }));
    await u.clear(screen.getAllByLabelText(/アイテム名/)[1]!);
    await u.click(screen.getByRole('button', { name: '2 件を登録する' }));
    expect(screen.getAllByLabelText(/アイテム名/)[1]).toHaveAccessibleDescription('入力してください。');
    expect(screen.getByRole('alert')).toHaveTextContent('入力内容に誤りがあります');
    expect(sent('POST', '/items/store')).toHaveLength(0);
  });

  it('通信が切れて結果が分からなければ、同じ冪等キーで送り直す', async () => {
    let calls = 0;
    const { sent } = renderRegistration({
      'GET /jobs/job-1': () =>
        json(200, {
          job_id: 'job-1',
          type: 'item_analysis',
          status: 'completed',
          result: { detected_items: DETECTED },
        }),
      'POST /items/store': () => {
        if (++calls === 1) throw new TypeError('network');
        return json(200, { data: [{ id: 1 }, { id: 2 }] });
      },
    });
    const u = await selectAndAnalyze();
    await poll();
    await u.click(await screen.findByRole('button', { name: '2 件の情報を確認する' }));
    await u.click(screen.getByRole('button', { name: '2 件を登録する' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('通信できませんでした');
    await u.click(screen.getByRole('button', { name: '2 件を登録する' }));
    expect(await screen.findByRole('heading', { name: '2 件のアイテムを登録しました' })).toBeInTheDocument();
    const [first, second] = sent('POST', '/items/store');
    expect(first!.headers.get('Idempotency-Key')).toBe(second!.headers.get('Idempotency-Key'));
  });

  it('一時領域の画像がなければ、画像の選択からやり直す', async () => {
    renderRegistration({
      'GET /jobs/job-1': () =>
        json(200, {
          job_id: 'job-1',
          type: 'item_analysis',
          status: 'completed',
          result: { detected_items: DETECTED },
        }),
      'POST /items/store': () => json(400, { message: 'image_not_found' }),
    });
    const u = await selectAndAnalyze();
    await poll();
    await u.click(await screen.findByRole('button', { name: '2 件の情報を確認する' }));
    await u.click(screen.getByRole('button', { name: '2 件を登録する' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('画像をもう一度選んでください');
    expect(screen.getByRole('heading', { name: 'アイテム登録' })).toBeInTheDocument();
  });

  it('問い合わせが一時的に失敗しても、問い合わせを続ける', async () => {
    let calls = 0;
    renderRegistration({
      'GET /jobs/job-1': () => {
        calls += 1;
        if (calls === 1) throw new TypeError('network');
        if (calls === 2) return json(503, { message: 'service_unavailable' });
        return json(200, {
          job_id: 'job-1',
          type: 'item_analysis',
          status: 'completed',
          result: { detected_items: DETECTED },
        });
      },
    });
    await selectAndAnalyze();
    await poll(3);
    expect(await screen.findByRole('heading', { name: '登録するアイテムの選択' })).toBeInTheDocument();
  });

  it('時間内に完了しなければ、失敗として再実行できるようにする', async () => {
    renderRegistration({
      'GET /jobs/job-1': () => json(200, { job_id: 'job-1', type: 'item_analysis', status: 'processing' }),
    });
    await selectAndAnalyze();
    await act(() => vi.advanceTimersByTimeAsync(POLL_TIMEOUT_MS + POLL_INTERVAL_MS * 2));
    expect(await screen.findByRole('alert')).toHaveTextContent('解析に時間がかかっています');
    expect(screen.getByRole('button', { name: 'もう一度解析する' })).toBeInTheDocument();
  });

  it('一度に登録できる 10 件までしか選べない', async () => {
    const many = Array.from({ length: 12 }, (_, index) => ({ ...DETECTED[0], name: `服 ${index + 1}` }));
    renderRegistration({
      'GET /jobs/job-1': () =>
        json(200, { job_id: 'job-1', type: 'item_analysis', status: 'completed', result: { detected_items: many } }),
    });
    await selectAndAnalyze();
    await poll();
    expect(await screen.findByText(/一度に登録できるのは 10 件までです/)).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /服 11/ })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: /服 11/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: '10 件の情報を確認する' })).toBeEnabled();
  });

  it('確認・編集から戻って同じものを選んだら、直した内容を残す', async () => {
    renderRegistration({
      'GET /jobs/job-1': () =>
        json(200, {
          job_id: 'job-1',
          type: 'item_analysis',
          status: 'completed',
          result: { detected_items: DETECTED },
        }),
    });
    const u = await selectAndAnalyze();
    await poll();
    await u.click(await screen.findByRole('button', { name: '2 件の情報を確認する' }));
    await u.type(screen.getAllByLabelText('ブランド')[0]!, 'cloop');
    await u.click(screen.getByRole('button', { name: '前の画面へ戻る' }));
    await u.click(screen.getByRole('button', { name: '2 件の情報を確認する' }));
    expect(screen.getAllByLabelText('ブランド')[0]).toHaveValue('cloop');
  });

  it('同じ操作を処理中（409）なら、送り直しても同じ冪等キーを使う', async () => {
    let calls = 0;
    const { sent } = renderRegistration({
      'GET /jobs/job-1': () =>
        json(200, {
          job_id: 'job-1',
          type: 'item_analysis',
          status: 'completed',
          result: { detected_items: DETECTED },
        }),
      'POST /items/store': () =>
        ++calls === 1 ? json(409, { message: 'duplicated_request' }) : json(200, { data: [{ id: 1 }, { id: 2 }] }),
    });
    const u = await selectAndAnalyze();
    await poll();
    await u.click(await screen.findByRole('button', { name: '2 件の情報を確認する' }));
    await u.click(screen.getByRole('button', { name: '2 件を登録する' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('同じ操作を処理しています');
    await u.click(screen.getByRole('button', { name: '2 件を登録する' }));
    expect(await screen.findByRole('heading', { name: '2 件のアイテムを登録しました' })).toHaveFocus();
    const [first, second] = sent('POST', '/items/store');
    expect(first!.headers.get('Idempotency-Key')).toBe(second!.headers.get('Idempotency-Key'));
  });
});
