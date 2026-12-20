import { router } from 'expo-router';

import { useRegistration } from './useRegistration';

/** 登録対象の選択画面のロジック。 */
export function useSelectItems() {
  const { photo, selectedIds, toggleSelected } = useRegistration();

  return {
    detections: photo?.detections ?? [],
    isSelected: (id: string) => selectedIds.includes(id),
    toggle: toggleSelected,
    canProceed: selectedIds.length > 0,
    back: () => router.back(),
    proceed: () => router.push('/items/new/edit'),
  };
}
