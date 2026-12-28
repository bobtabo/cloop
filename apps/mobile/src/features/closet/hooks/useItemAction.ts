/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { apiErrorOf, describeApiError, networkError } from '@cloop/api';
import { useState } from 'react';

import type { ActionResult, ItemBusy } from './useItemDetail';

type Response = { data?: unknown; error?: unknown; response: globalThis.Response };

/**
 * アイテムへの操作を 1 つずつ送り、処理中の操作を持ちます。
 *
 * @returns 処理中の操作と、操作を送る処理
 * @author satoshi.nagashiba@gmail.com
 */
export function useItemAction() {
  const [busy, setBusy] = useState<ItemBusy>(null);

  /**
   * 操作を送り、結果をエラーの説明にします。
   * 続きの処理（読み込み直しなど）が終わるまで、処理中のままにします。
   *
   * @param kind - 操作の種類
   * @param send - 送る処理
   * @param then - 送れたときの続きの処理
   * @returns 操作の結果
   */
  const run = async (
    kind: ItemBusy,
    send: () => Promise<Response>,
    then: (data: unknown) => Promise<void> | void = () => undefined,
  ): Promise<ActionResult> => {
    setBusy(kind);
    try {
      const response = await send();
      if (response.data === undefined) return { ok: false, error: describeApiError(apiErrorOf(response)) };
      await then(response.data);
      return { ok: true };
    } catch {
      return { ok: false, error: describeApiError(networkError()) };
    } finally {
      setBusy(null);
    }
  };

  return { busy, run };
}
