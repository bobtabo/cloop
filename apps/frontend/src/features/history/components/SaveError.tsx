/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { type ApiError, describeApiError } from '@cloop/api';

import { Button } from '@/shared/components';

/**
 * 保存に失敗したときの表示のコンポーネントです。
 * ほかの操作で内容が変わっていたら（409）、最新の内容を読み込めるようにします。
 *
 * @param props - 失敗・読み込み直す処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SaveError({ error, onReload }: { error: ApiError; onReload: () => void }) {
  return (
    // 削除の確認では文章（p）の中に出すため、span で包む
    <span role="alert" className="mt-2 flex flex-col gap-1.5 text-sm font-bold text-danger">
      {describeApiError(error).message}
      {error.status === 409 && <Button label="最新の内容を読み込む" icon="refresh" onClick={onReload} />}
    </span>
  );
}
