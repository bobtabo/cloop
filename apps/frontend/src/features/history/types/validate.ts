/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type FieldError, validateSchema } from '@cloop/api';
import { compareDates, isDateString } from '@cloop/shared';

import type { WearForm } from './wear-form';
import { toWearInput } from './wear-form';

/**
 * 着用情報の入力を確かめます（形式に加え、着用日は今日以前・活動地域とアイテムは必須）。
 *
 * @param form - 着用情報の入力
 * @param today - 今日の日付
 * @returns 項目のエラー（なければ空）
 */
export function validateWearForm(form: WearForm, today: string): FieldError[] {
  const errors: FieldError[] = [];
  if (!form.wornOn) errors.push({ field: 'worn_on', code: 'required' });
  else if (isDateString(form.wornOn) && compareDates(form.wornOn, today) > 0)
    errors.push({ field: 'worn_on', code: 'out_of_range' });
  if (!form.region) errors.push({ field: 'region', code: 'required' });
  if (form.items.length === 0) errors.push({ field: 'item_ids', code: 'required' });
  if (errors.length > 0) return errors;
  const checked = validateSchema('WearRecordInput', toWearInput(form));
  return checked.ok ? [] : checked.errors;
}
