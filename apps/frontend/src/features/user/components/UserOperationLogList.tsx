/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserOperationLog } from '../types/user-row';

/**
 * 利用者への操作の記録の一覧のコンポーネントです。
 *
 * @param props - 操作の記録
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function UserOperationLogList({ logs }: { logs: readonly UserOperationLog[] }) {
  return (
    <section className="mt-10 border-t border-border pt-8">
      <h3 className="text-lg font-bold">操作の記録</h3>
      {logs.length === 0 ? (
        <p className="mt-4 text-base text-text-muted">操作の記録はありません。</p>
      ) : (
        <ol className="mt-4 flex flex-col gap-4">
          {logs.map((log) => (
            <li key={`${log.at}-${log.action}`} className="border-l-2 border-primary-soft pl-4">
              <p className="text-sm text-text-muted">
                {log.at}・{log.staff}
              </p>
              <p className="mt-1 text-base">
                <span className="font-bold">{log.action}</span>：{log.detail}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
