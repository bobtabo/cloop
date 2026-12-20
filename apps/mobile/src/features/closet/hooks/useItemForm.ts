import { useEffect, useState } from 'react';

import { itemCategories, type Item, type ItemInput } from '../types';

const emptyInput: ItemInput = { name: '', category: 'トップス', color: '', material: '', season: '', brand: '' };

const toInput = (item?: Item): ItemInput =>
  item
    ? { name: item.name, category: item.category, color: item.color, material: item.material, season: item.season, brand: item.brand }
    : emptyInput;

/** アイテムの追加・編集フォームの入力値。ダイアログを開くたびに初期値に戻す。 */
export function useItemForm(visible: boolean, item?: Item) {
  const [input, setInput] = useState<ItemInput>(() => toInput(item));

  useEffect(() => {
    if (visible) setInput(toInput(item));
  }, [visible, item]);

  return {
    input,
    categories: itemCategories,
    setField: <K extends keyof ItemInput>(key: K, value: ItemInput[K]) => setInput((current) => ({ ...current, [key]: value })),
    /** アイテム名は必須 */
    canSubmit: input.name.trim().length > 0,
  };
}
