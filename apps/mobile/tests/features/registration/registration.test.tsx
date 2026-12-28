/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMemoryTokenStore, errorMessages, jobErrorMessages } from '@cloop/api';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { useEffect, useState } from 'react';

import { ToastProvider } from '@/shared/components';

import { AuthSessionProvider } from '../../../src/features/auth/hooks/AuthSessionProvider';
import { PURCHASE_DATE_ERROR } from '../../../src/features/closet/types';
import { AnalyzingScreen } from '../../../src/features/registration/components/AnalyzingScreen';
import { CameraScreen } from '../../../src/features/registration/components/CameraScreen';
import { CompleteScreen } from '../../../src/features/registration/components/CompleteScreen';
import { EditItemsScreen } from '../../../src/features/registration/components/EditItemsScreen';
import { MethodScreen } from '../../../src/features/registration/components/MethodScreen';
import { PhotoConfirmScreen } from '../../../src/features/registration/components/PhotoConfirmScreen';
import { SelectItemsScreen } from '../../../src/features/registration/components/SelectItemsScreen';
import {
  NOTHING_DETECTED,
  RegistrationProvider,
  TOO_MANY_PHOTOS,
} from '../../../src/features/registration/hooks/useRegistration';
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
      dismissTo: jest.fn((href: MockHref) => mockGo([href])),
    },
    useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
    Redirect: ({ href }: { href: MockHref }) => {
      useEffect(() => mockGo([href]), [href]);
      return null;
    },
  };
});
jest.mock('@/shared/hooks/useOnline', () => ({ useOnline: () => true }));
// アプリが前面に戻ったことを、テストから起こせるようにする
const mockAppActive: { current: (() => void) | null } = { current: null };
jest.mock('@/shared/hooks/useAppActive', () => ({
  useAppActive: (onActive: () => void) => {
    mockAppActive.current = onActive;
  },
}));
jest.mock('expo-status-bar', () => ({ setStatusBarStyle: jest.fn() }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: jest.fn((uri: string) => {
      const context = {
        resize: jest.fn(),
        renderAsync: jest.fn(async () => ({
          saveAsync: jest.fn(async () => ({ uri: `${uri}.jpg` })),
          release: jest.fn(),
        })),
        release: jest.fn(),
      };
      context.resize.mockReturnValue(context);
      return context;
    }),
  },
}));
const mockTakePicture = jest.fn();
const mockRequestPermission = jest.fn();
const mockGetPermission = jest.fn();
let mockCameraPermission: { granted: boolean; canAskAgain: boolean } | null = { granted: true, canAskAgain: true };
jest.mock('expo-camera', () => {
  const React = jest.requireActual<{
    forwardRef: (render: (props: { onCameraReady?: () => void }, ref: unknown) => null) => unknown;
    useImperativeHandle: (ref: unknown, create: () => unknown, deps: unknown[]) => void;
    useEffect: (effect: () => void, deps: unknown[]) => void;
  }>('react');
  const CameraView = React.forwardRef((props, ref) => {
    // 本物と同じく、カメラの部品は描き直しても同じものを渡す
    React.useImperativeHandle(ref, () => ({ takePictureAsync: mockTakePicture }), []);
    const { onCameraReady } = props;
    React.useEffect(() => onCameraReady?.(), [onCameraReady]);
    return null;
  });
  return { CameraView, useCameraPermissions: () => [mockCameraPermission, mockRequestPermission, mockGetPermission] };
});
// ジョブの問い合わせを待たずに行う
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

const pickImages = launchImageLibraryAsync as jest.Mock;
const asset = (name: string) => ({ uri: `file:///${name}.heic`, width: 4032, height: 3024 });

const UPLOADS = (count: number) => ({
  data: Array.from({ length: count }, (_, index) => ({
    image_key: `tmp/key-${index + 1}`,
    url: 'https://storage.test/upload',
    fields: { key: `tmp/key-${index + 1}`, policy: 'p' },
    expires_at: '2026-12-28T01:00:00Z',
  })),
});
const DETECTED = [
  { name: 'ブルーのニット', category: 'tops', color: 'blue', material: 'ウール', image_keys: ['tmp/key-1'] },
  { name: 'デニム', category: 'bottoms', color: 'navy', image_keys: ['tmp/key-2'] },
];
const registered = (id: number, name: string) => ({
  id,
  name,
  category: 'tops',
  color: 'blue',
  is_favorite: false,
  images: [{ id: id * 10, url: `https://images.test/${id}.jpg` }],
  product: null,
  last_worn_on: null,
  wear_count: 0,
  version: 1,
  created_at: '2026-12-28T00:00:00Z',
  updated_at: '2026-12-28T00:00:00Z',
});

const SCREENS: Record<string, () => React.JSX.Element> = {
  '/items/new': () => <MethodScreen />,
  '/items/new/camera': () => <CameraScreen />,
  '/items/new/confirm': () => <PhotoConfirmScreen />,
  '/items/new/analyzing': () => <AnalyzingScreen />,
  '/items/new/select': () => <SelectItemsScreen />,
  '/items/new/edit': () => <EditItemsScreen />,
  '/items/new/complete': () => <CompleteScreen />,
  '/closet': () => <></>,
};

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
  const top = stack.at(-1) ?? '/items/new';
  const path = typeof top === 'string' ? top : top.pathname;
  return SCREENS[path]?.() ?? null;
}

const uploads: Request[] = [];
let polls = 0;

async function renderFlow(routes: Record<string, Handler> = {}, start: MockHref = '/items/new') {
  mockNavigation.stack = [start];
  const api = fakeFetch({
    'GET /auth/me': () => json(200, { login_provider: 'google', avatar_url: null }),
    'POST /uploads/store': async (request) =>
      json(200, UPLOADS(((await request.json()) as { files: unknown[] }).files.length)),
    'POST /item-analyses/store': () => json(202, { job_id: 'job-1', status: 'queued' }),
    // はじめの問い合わせは処理中を返し、完了するまで問い合わせ続けることを確かめる
    'GET /jobs/job-1': () =>
      ++polls === 1
        ? json(200, { job_id: 'job-1', type: 'item_analysis', status: 'processing' })
        : json(200, {
            job_id: 'job-1',
            type: 'item_analysis',
            status: 'completed',
            result: { detected_items: DETECTED },
          }),
    'POST /items/store': async (request) => {
      const body = (await request.json()) as { items: { name: string }[] };
      return json(200, { data: body.items.map((item, index) => registered(index + 1, item.name)) });
    },
    ...routes,
  });
  await render(
    <AuthSessionProvider
      baseUrl={BASE}
      fetch={api.fetch}
      tokenStore={createMemoryTokenStore({ userId: 1, accessToken: 'jwt-1' })}
    >
      <ToastProvider>
        <RegistrationProvider>
          <Flow />
        </RegistrationProvider>
      </ToastProvider>
    </AuthSessionProvider>,
  );
  return api;
}

beforeEach(() => {
  uploads.length = 0;
  polls = 0;
  mockCameraPermission = { granted: true, canAskAgain: true };
  // 署名付き URL への送信（API のクライアントを通らない）
  globalThis.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    uploads.push(new Request(input, init));
    return new Response(null, { status: 204 });
  }) as unknown as typeof fetch;
  pickImages.mockResolvedValue({ canceled: false, assets: [asset('a'), asset('b')] });
});

/**
 * 画像を選んで、解析まで進めます。
 */
async function pickAndAnalyze() {
  await fireEvent.press(screen.getByRole('button', { name: /画像を選択/ }));
  await fireEvent.press(await screen.findByRole('button', { name: '2枚の画像で解析する' }));
}

describe('アイテム登録', () => {
  it('画像を選び、送って解析し、選んだアイテムを確かめてまとめて登録する', async () => {
    const api = await renderFlow();
    expect(screen.getByText(/服だけが写った写真がおすすめです/)).toBeOnTheScreen();
    await pickAndAnalyze();
    expect(pickImages).toHaveBeenCalledWith(expect.objectContaining({ selectionLimit: 10, exif: false }));

    // 登録対象の選択
    expect(await screen.findByRole('checkbox', { name: 'ブルーのニット（トップス）' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'デニム（ボトムス）' })).toBeChecked();
    // 縮小した JPEG を、署名付き URL に送った
    expect(await api.sent('POST', '/uploads/store')[0]!.json()).toEqual({
      files: [{ content_type: 'image/jpeg' }, { content_type: 'image/jpeg' }],
    });
    expect(uploads).toHaveLength(2);
    expect(await api.sent('POST', '/item-analyses/store')[0]!.json()).toEqual({
      image_keys: ['tmp/key-1', 'tmp/key-2'],
    });
    await fireEvent.press(screen.getByRole('button', { name: '選択したアイテムで進む' }));

    // 情報の確認・編集（解析の結果が入っている、値のある素材は、その他の項目を開いて出す）
    expect(screen.getByLabelText('アイテム名')).toHaveDisplayValue('ブルーのニット');
    expect(screen.getByLabelText('素材')).toHaveDisplayValue('ウール');
    await fireEvent.changeText(screen.getByLabelText('ブランド'), 'cloop');
    await fireEvent.press(screen.getByRole('button', { name: '次へ（2/2）' }));
    expect(screen.getByLabelText('アイテム名')).toHaveDisplayValue('デニム');
    await fireEvent.press(screen.getByRole('button', { name: 'この内容で登録する' }));

    expect(await screen.findByText('2件のアイテムを\n登録しました！')).toBeOnTheScreen();
    const [store] = api.sent('POST', '/items/store');
    expect(store!.headers.get('Idempotency-Key')).toBeTruthy();
    const body = (await store!.json()) as { items: Record<string, unknown>[] };
    expect(body.items[0]).toMatchObject({ name: 'ブルーのニット', brand: 'cloop', image_keys: ['tmp/key-1'] });
    expect(body.items[1]).toMatchObject({ name: 'デニム', category: 'bottoms', image_keys: ['tmp/key-2'] });
  });

  it('選べる枚数を超えたら、超えた分は使わず、その旨を出す', async () => {
    pickImages.mockResolvedValue({
      canceled: false,
      assets: Array.from({ length: 11 }, (_, index) => asset(`p${index}`)),
    });
    await renderFlow();
    await fireEvent.press(screen.getByRole('button', { name: /画像を選択/ }));
    expect(await screen.findByRole('button', { name: '10枚の画像で解析する' })).toBeOnTheScreen();
    expect(screen.getByText(TOO_MANY_PHOTOS)).toBeOnTheScreen();
  });

  it('選択画面をやめたら、登録方法の選択のまま', async () => {
    pickImages.mockResolvedValue({ canceled: true, assets: null });
    await renderFlow();
    await fireEvent.press(screen.getByRole('button', { name: /画像を選択/ }));
    expect(screen.getByText('登録方法を選択')).toBeOnTheScreen();
  });

  it('何も検出できなければ、その旨を出し、画像を選び直せる', async () => {
    await renderFlow({
      'GET /jobs/job-1': () =>
        json(200, { job_id: 'job-1', type: 'item_analysis', status: 'completed', result: { detected_items: [] } }),
    });
    await pickAndAnalyze();
    expect(await screen.findByText(NOTHING_DETECTED)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: '画像を選び直す' }));
    expect(await screen.findByText('選択した画像を確認')).toBeOnTheScreen();
  });

  it('解析を受け付けられなかったら再試行でき、画像は送り直さない', async () => {
    let unavailable = true;
    const api = await renderFlow({
      'POST /item-analyses/store': () =>
        unavailable ? json(503, { message: 'service_unavailable' }) : json(202, { job_id: 'job-1', status: 'queued' }),
    });
    await pickAndAnalyze();
    unavailable = false;
    await fireEvent.press(await screen.findByRole('button', { name: '再試行' }));
    expect(await screen.findByRole('checkbox', { name: 'デニム（ボトムス）' })).toBeOnTheScreen();
    expect(api.sent('POST', '/uploads/store')).toHaveLength(1);
    expect(api.sent('POST', '/item-analyses/store')).toHaveLength(2);
  });

  it('解析のジョブが失敗したら再試行でき、画像の期限切れに備えて送り直す', async () => {
    let failed = true;
    const api = await renderFlow({
      'GET /jobs/job-1': () =>
        json(200, {
          job_id: 'job-1',
          type: 'item_analysis',
          status: failed ? 'failed' : 'completed',
          result: failed ? undefined : { detected_items: DETECTED },
        }),
    });
    await pickAndAnalyze();
    expect(await screen.findByText(jobErrorMessages.analysis_failed)).toBeOnTheScreen();
    failed = false;
    await fireEvent.press(screen.getByRole('button', { name: '再試行' }));
    expect(await screen.findByRole('checkbox', { name: 'デニム（ボトムス）' })).toBeOnTheScreen();
    expect(api.sent('POST', '/uploads/store')).toHaveLength(2);
    expect(api.sent('POST', '/item-analyses/store')).toHaveLength(2);
  });

  it('入力に誤りがあれば送らず、エラーのあるアイテムに移る', async () => {
    const api = await renderFlow();
    await pickAndAnalyze();
    await fireEvent.press(await screen.findByRole('button', { name: '選択したアイテムで進む' }));
    await fireEvent.changeText(screen.getByLabelText('購入日（年/月/日）'), '2999/01/01');
    await fireEvent.press(screen.getByRole('button', { name: '次へ（2/2）' }));
    await fireEvent.press(screen.getByRole('button', { name: 'この内容で登録する' }));
    expect(await screen.findByText(PURCHASE_DATE_ERROR)).toBeOnTheScreen();
    expect(screen.getByLabelText('アイテム名')).toHaveDisplayValue('ブルーのニット');
    expect(api.sent('POST', '/items/store')).toHaveLength(0);
  });

  it('通信が切れて結果が分からなければ、同じ冪等キーで送り直す', async () => {
    let fail = true;
    const api = await renderFlow({
      'POST /items/store': async (request) => {
        if (fail) throw new TypeError('Network request failed');
        const body = (await request.json()) as { items: { name: string }[] };
        return json(200, { data: body.items.map((item, index) => registered(index + 1, item.name)) });
      },
    });
    await pickAndAnalyze();
    await fireEvent.press(await screen.findByRole('checkbox', { name: 'デニム（ボトムス）' }));
    await fireEvent.press(screen.getByRole('button', { name: '選択したアイテムで進む' }));
    await fireEvent.press(screen.getByRole('button', { name: 'この内容で登録する' }));
    expect(await screen.findByRole('alert')).toBeOnTheScreen();
    fail = false;
    await fireEvent.press(screen.getByRole('button', { name: 'この内容で登録する' }));
    expect(await screen.findByText('1件のアイテムを\n登録しました！')).toBeOnTheScreen();
    const [first, second] = api.sent('POST', '/items/store');
    expect(second!.headers.get('Idempotency-Key')).toBe(first!.headers.get('Idempotency-Key'));
  });

  it('結果が分からない登録は、選択に戻って同じものを選び直しても、同じ冪等キーで送る', async () => {
    let fail = true;
    const api = await renderFlow({
      'POST /items/store': async (request) => {
        if (fail) throw new TypeError('Network request failed');
        const body = (await request.json()) as { items: { name: string }[] };
        return json(200, { data: body.items.map((item, index) => registered(index + 1, item.name)) });
      },
    });
    await pickAndAnalyze();
    await fireEvent.press(await screen.findByRole('checkbox', { name: 'デニム（ボトムス）' }));
    await fireEvent.press(screen.getByRole('button', { name: '選択したアイテムで進む' }));
    await fireEvent.press(screen.getByRole('button', { name: 'この内容で登録する' }));
    expect(await screen.findByRole('alert')).toBeOnTheScreen();
    fail = false;
    await fireEvent.press(screen.getByRole('button', { name: '戻る' }));
    await fireEvent.press(await screen.findByRole('button', { name: '選択したアイテムで進む' }));
    await fireEvent.press(screen.getByRole('button', { name: 'この内容で登録する' }));
    expect(await screen.findByText('1件のアイテムを\n登録しました！')).toBeOnTheScreen();
    const [first, second] = api.sent('POST', '/items/store');
    expect(second!.headers.get('Idempotency-Key')).toBe(first!.headers.get('Idempotency-Key'));
  });

  it('画像の確認から追加するとき、同じ画像は二度は足さない', async () => {
    await renderFlow();
    await fireEvent.press(screen.getByRole('button', { name: /画像を選択/ }));
    expect(await screen.findByRole('button', { name: '2枚の画像で解析する' })).toBeOnTheScreen();
    pickImages.mockResolvedValue({ canceled: false, assets: [asset('b'), asset('c'), asset('c')] });
    await fireEvent.press(screen.getByRole('button', { name: '画像を追加' }));
    expect(await screen.findByRole('button', { name: '3枚の画像で解析する' })).toBeOnTheScreen();
  });

  it('一時領域の画像の期限が切れていたら、登録方法の選択に戻して案内する', async () => {
    await renderFlow({ 'POST /items/store': () => json(400, { message: 'image_not_found', errors: [] }) });
    await pickAndAnalyze();
    await fireEvent.press(await screen.findByRole('button', { name: '選択したアイテムで進む' }));
    await fireEvent.press(screen.getByRole('button', { name: '次へ（2/2）' }));
    await fireEvent.press(screen.getByRole('button', { name: 'この内容で登録する' }));
    expect(await screen.findByText(errorMessages.image_not_found)).toBeOnTheScreen();
    expect(screen.getByText('登録方法を選択')).toBeOnTheScreen();
  });

  it('カメラで撮影して、画像の確認に進む', async () => {
    mockTakePicture.mockResolvedValue({ uri: 'file:///shot.jpg', width: 3024, height: 4032 });
    await renderFlow({}, '/items/new/camera');
    await waitFor(() => expect(screen.getByRole('button', { name: '撮影する' })).toBeEnabled());
    await fireEvent.press(screen.getByRole('button', { name: '撮影する' }));
    expect(await screen.findByText('撮影した画像を確認')).toBeOnTheScreen();
    expect(mockTakePicture).toHaveBeenCalledWith(expect.objectContaining({ exif: false }));
  });

  it('設定で許可してアプリに戻ったら、許可の状態を取り直す', async () => {
    mockCameraPermission = { granted: false, canAskAgain: false };
    await renderFlow({}, '/items/new/camera');
    expect(screen.getByRole('button', { name: '設定を開く' })).toBeOnTheScreen();
    mockGetPermission.mockClear();
    await act(async () => mockAppActive.current?.());
    expect(mockGetPermission).toHaveBeenCalled();
  });

  it('カメラが許可されていなければ、許可を求める', async () => {
    mockCameraPermission = { granted: false, canAskAgain: true };
    await renderFlow({}, '/items/new/camera');
    expect(screen.getByRole('button', { name: '撮影する' })).toBeDisabled();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'カメラを許可する' })));
    expect(mockRequestPermission).toHaveBeenCalled();
  });
});
