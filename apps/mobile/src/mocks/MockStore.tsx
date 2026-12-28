/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { Item } from '@/features/closet';

import { mockItems } from './data';

/**
 * UI 確認用のモックの状態（アプリのメモリ上に保持し、再起動で初期化される）。
 * バックエンド連携時は、各 feature の api と状態管理（方式は #41 で決定）に置き換える。
 * 画面からは直接使わず、各 feature の hooks を経由して使う。
 */
type MockState = {
  items: Item[];
  hasUnreadNotification: boolean;
};

type MockActions = {
  markNotificationsRead: () => void;
};

type MockStore = MockState & MockActions;

const initialState: MockState = {
  items: mockItems,
  hasUnreadNotification: true,
};

const MockStoreContext = createContext<MockStore | null>(null);

/**
 * モックのデータ（マイワードローブのアイテム・通知）を持つコンポーネントです（バックエンド連携までの代わり）。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 */
export function MockStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<MockState>(initialState);

  const store = useMemo<MockStore>(() => {
    /**
     * 見本のデータを変えます。
     *
     * @param recipe - いまのデータから、変える項目を作る処理
     */
    const update = (recipe: (current: MockState) => Partial<MockState>) =>
      setState((current) => ({ ...current, ...recipe(current) }));

    return {
      ...state,
      /** お知らせを既読にします。 */
      markNotificationsRead: () => update(() => ({ hasUnreadNotification: false })),
    };
  }, [state]);

  return <MockStoreContext.Provider value={store}>{children}</MockStoreContext.Provider>;
}

/**
 * モックのデータと操作を返します。
 * MockStoreProvider の中で使います。
 *
 * @returns モックのデータと操作
 * @throws Error MockStoreProvider の外で使ったとき
 */
export function useMockStore() {
  const store = useContext(MockStoreContext);
  if (!store) throw new Error('useMockStore は MockStoreProvider の中で使う');
  return store;
}
