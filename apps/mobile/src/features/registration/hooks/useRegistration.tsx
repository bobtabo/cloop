import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { Item } from '@/features/closet';
import { useMockStore } from '@/mocks/MockStore';

import type { DetectedItem, ItemDraft, PhotoSource, RegistrationPhoto } from '../types';

type RegistrationState = {
  source?: PhotoSource;
  photo?: RegistrationPhoto;
  /** 登録対象として選んだ検出アイテムの id（検出順） */
  selectedIds: string[];
  /** 確認・編集中の情報（検出アイテムの id ごと） */
  drafts: Record<string, ItemDraft>;
  /** 登録したアイテム（完了画面に表示する） */
  registered: Item[];
};

type Registration = RegistrationState & {
  /** 選んだ検出アイテム（検出順） */
  selectedItems: DetectedItem[];
  setPhoto: (source: PhotoSource, photo: RegistrationPhoto) => void;
  toggleSelected: (id: string) => void;
  updateDraft: (id: string, draft: Partial<ItemDraft>) => void;
  /** 選んだアイテムをクローゼットに登録する */
  register: () => void;
  reset: () => void;
};

const initialState: RegistrationState = { selectedIds: [], drafts: {}, registered: [] };

const RegistrationContext = createContext<Registration | null>(null);

const toDraft = ({ name, category, color }: DetectedItem): ItemDraft => ({ name, category, color });

/** アイテム登録フローの状態。フロー内の画面で共有し、フローを抜けると破棄される。 */
export function RegistrationProvider({ children }: { children: ReactNode }) {
  const { addItem } = useMockStore();
  const [state, setState] = useState<RegistrationState>(initialState);

  const value = useMemo<Registration>(() => {
    const detections = state.photo?.detections ?? [];
    const selectedItems = detections.filter((item) => state.selectedIds.includes(item.id));

    return {
      ...state,
      selectedItems,
      setPhoto: (source, photo) =>
        setState({
          ...initialState,
          source,
          photo,
          // 検出したアイテムは、すべて登録対象にしておく
          selectedIds: photo.detections.map((item) => item.id),
          drafts: Object.fromEntries(photo.detections.map((item) => [item.id, toDraft(item)])),
        }),
      toggleSelected: (id) =>
        setState((current) => ({
          ...current,
          selectedIds: current.selectedIds.includes(id)
            ? current.selectedIds.filter((selectedId) => selectedId !== id)
            : [...current.selectedIds, id],
        })),
      updateDraft: (id, draft) =>
        setState((current) => ({ ...current, drafts: { ...current.drafts, [id]: { ...current.drafts[id], ...draft } } })),
      register: () => {
        const registered = selectedItems.map((item) => {
          const draft = state.drafts[item.id] ?? toDraft(item);
          return addItem({ ...draft, name: draft.name.trim(), material: '', season: '', brand: '', image: item.image });
        });
        setState((current) => ({ ...current, registered }));
      },
      reset: () => setState(initialState),
    };
  }, [state, addItem]);

  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>;
}

export function useRegistration() {
  const registration = useContext(RegistrationContext);
  if (!registration) throw new Error('useRegistration は RegistrationProvider の中で使う');
  return registration;
}
