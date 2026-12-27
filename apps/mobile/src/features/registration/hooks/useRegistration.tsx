/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { Item } from '@/features/closet';
import { useMockStore } from '@/mocks/MockStore';

import type { DetectedItem, ItemDraft, PhotoSource, RegistrationPhoto } from '../types';

type RegistrationState = {
  /** 登録を始めた方法（確認画面の見出し・ボタンの文言に使う） */
  source?: PhotoSource;
  /** 撮影・選択した画像（撮影・選択した順） */
  photos: RegistrationPhoto[];
  /** 登録対象として選んだ検出アイテムの id（検出順） */
  selectedIds: string[];
  /** 確認・編集中の情報（検出アイテムの id ごと） */
  drafts: Record<string, ItemDraft>;
  /** 登録したアイテム（完了画面に表示する） */
  registered: Item[];
};

type Registration = RegistrationState & {
  /** すべての画像から検出したアイテム（同じアイテムは 1 つにまとめる） */
  detections: DetectedItem[];
  /** 選んだ検出アイテム（検出順） */
  selectedItems: DetectedItem[];
  /** 画像を選び直す（source から登録を始め直す） */
  setPhotos: (source: PhotoSource, photos: RegistrationPhoto[]) => void;
  /** 画像を追加・入れ替えする（source は変えない） */
  updatePhotos: (photos: RegistrationPhoto[]) => void;
  removePhoto: (id: string) => void;
  toggleSelected: (id: string) => void;
  updateDraft: (id: string, draft: Partial<ItemDraft>) => void;
  /** 選んだアイテムをクローゼットに登録する */
  register: () => void;
  reset: () => void;
};

/**
 * 検出したアイテムを、登録の下書きにします。
 *
 * @param props - プロパティ
 * @returns 登録の下書き
 */
const toDraft = ({ name, category, color }: DetectedItem): ItemDraft => ({ name, category, color });

const initialState: RegistrationState = { photos: [], selectedIds: [], drafts: {}, registered: [] };

/**
 * 画像の検出結果をまとめます。複数の画像に写った同じアイテムは、1 つにします。
 *
 * @param photos - 画像の一覧
 * @returns 検出したアイテムの一覧
 */
const mergeDetections = (photos: RegistrationPhoto[]) => {
  const merged = new Map<string, DetectedItem>();
  photos.forEach((photo) => photo.detections.forEach((item) => merged.has(item.id) || merged.set(item.id, item)));
  return [...merged.values()];
};

/**
 * 画像を差し替えた後の状態を作ります。検出したアイテムはすべて登録対象にし、前から写っていたアイテムの選択・編集内容は引き継ぎます。
 *
 * @param current - いまの状態
 * @param photos - 差し替える画像
 * @returns 差し替えた後の状態
 */
const withPhotos = (current: RegistrationState, photos: RegistrationPhoto[]): RegistrationState => {
  const detections = mergeDetections(photos);
  const previous = new Set(mergeDetections(current.photos).map((item) => item.id));
  return {
    ...current,
    photos,
    selectedIds: detections
      .filter((item) => !previous.has(item.id) || current.selectedIds.includes(item.id))
      .map((item) => item.id),
    drafts: Object.fromEntries(detections.map((item) => [item.id, current.drafts[item.id] ?? toDraft(item)])),
  };
};

const RegistrationContext = createContext<Registration | null>(null);

/**
 * アイテム登録フローの状態を持つコンポーネントです。フロー内の画面で共有し、フローを抜けると破棄されます。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 */
export function RegistrationProvider({ children }: { children: ReactNode }) {
  const { addItem } = useMockStore();
  const [state, setState] = useState<RegistrationState>(initialState);

  const value = useMemo<Registration>(() => {
    const detections = mergeDetections(state.photos);
    const selectedItems = detections.filter((item) => state.selectedIds.includes(item.id));

    return {
      ...state,
      detections,
      selectedItems,
      setPhotos: (source, photos) => setState(withPhotos({ ...initialState, source }, photos)),
      updatePhotos: (photos) => setState((current) => withPhotos(current, photos)),
      removePhoto: (id) =>
        setState((current) =>
          withPhotos(
            current,
            current.photos.filter((photo) => photo.id !== id),
          ),
        ),
      toggleSelected: (id) =>
        setState((current) => ({
          ...current,
          selectedIds: current.selectedIds.includes(id)
            ? current.selectedIds.filter((selectedId) => selectedId !== id)
            : [...current.selectedIds, id],
        })),
      updateDraft: (id, draft) =>
        setState((current) => ({
          ...current,
          drafts: { ...current.drafts, [id]: { ...current.drafts[id], ...draft } },
        })),
      register: () => {
        const registered = selectedItems.map((item) => {
          const draft = state.drafts[item.id] ?? toDraft(item);
          return addItem({ ...draft, name: draft.name.trim(), material: '', brand: '', image: item.image });
        });
        setState((current) => ({ ...current, registered }));
      },
      reset: () => setState(initialState),
    };
  }, [state, addItem]);

  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>;
}

/**
 * アイテム登録フローの状態と操作を返します。RegistrationProvider の中で使います。
 *
 * @returns フローの状態と操作
 * @throws Error RegistrationProvider の外で使ったとき
 */
export function useRegistration() {
  const registration = useContext(RegistrationContext);
  if (!registration) throw new Error('useRegistration は RegistrationProvider の中で使う');
  return registration;
}
