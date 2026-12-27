/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { Item, ItemInput } from '@/features/closet/types';
import type { WearRecord } from '@/features/history/types';

import { mockItems } from './data';
import { mockWearHistory } from './wearHistory';

/**
 * UI 確認用のモックの状態（アプリのメモリ上に保持し、再起動で初期化される）。
 * バックエンド連携時は、各 feature の api と状態管理（方式は #41 で決定）に置き換える。
 * 画面からは直接使わず、各 feature の hooks を経由して使う。
 */
type MockState = {
  items: Item[];
  favoriteItemIds: string[];
  wearHistory: WearRecord[];
  hasUnreadNotification: boolean;
};

type MockActions = {
  /** アイテムを追加する。image は登録時の写真（未指定なら「画像なし」） */
  addItem: (input: ItemInput & Pick<Item, 'image'>) => Item;
  /** アイテムを更新する（編集の入力項目・外部サービスの商品情報） */
  updateItem: (id: string, input: Partial<Omit<Item, 'id'>>) => void;
  removeItem: (id: string) => void;
  toggleFavorite: (id: string) => void;
  addWearRecord: (record: Omit<WearRecord, 'id'>) => void;
  markNotificationsRead: () => void;
};

type MockStore = MockState & MockActions;

const initialState: MockState = {
  items: mockItems,
  favoriteItemIds: [],
  wearHistory: mockWearHistory,
  hasUnreadNotification: true,
};

const MockStoreContext = createContext<MockStore | null>(null);

let sequence = 0;
/**
 * モックのデータの ID を作ります。
 *
 * @param prefix - ID の接頭辞
 * @returns ID
 */
const nextId = (prefix: string) => `${prefix}-${Date.now()}-${++sequence}`;

/**
 * モックのデータ（アイテム・着用履歴・利用設定など）を持つコンポーネントです（バックエンド連携までの代わり）。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 */
export function MockStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<MockState>(initialState);

  const store = useMemo<MockStore>(() => {
    const update = (recipe: (current: MockState) => Partial<MockState>) =>
      setState((current) => ({ ...current, ...recipe(current) }));

    return {
      ...state,
      addItem: (input) => {
        const item: Item = { ...input, id: nextId('item') };
        update((current) => ({ items: [...current.items, item] }));
        return item;
      },
      updateItem: (id, input) =>
        update((current) => ({ items: current.items.map((item) => (item.id === id ? { ...item, ...input } : item)) })),
      removeItem: (id) =>
        update((current) => ({
          items: current.items.filter((item) => item.id !== id),
          favoriteItemIds: current.favoriteItemIds.filter((favoriteId) => favoriteId !== id),
        })),
      toggleFavorite: (id) =>
        update((current) => ({
          favoriteItemIds: current.favoriteItemIds.includes(id)
            ? current.favoriteItemIds.filter((favoriteId) => favoriteId !== id)
            : [...current.favoriteItemIds, id],
        })),
      addWearRecord: (record) =>
        update((current) => ({ wearHistory: [{ ...record, id: nextId('wear') }, ...current.wearHistory] })),
      markNotificationsRead: () => update(() => ({ hasUnreadNotification: false })),
    };
  }, [state]);

  return <MockStoreContext.Provider value={store}>{children}</MockStoreContext.Provider>;
}

/**
 * モックのデータと操作を返します。MockStoreProvider の中で使います。
 *
 * @returns モックのデータと操作
 * @throws Error MockStoreProvider の外で使ったとき
 */
export function useMockStore() {
  const store = useContext(MockStoreContext);
  if (!store) throw new Error('useMockStore は MockStoreProvider の中で使う');
  return store;
}
