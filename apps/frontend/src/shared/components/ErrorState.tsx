/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Button } from './Button';
import { Icon } from './Icon';

type ErrorStateProps = {
  /** エラーの文言（describeApiError などで作る） */
  message: string;
  /** 指定すると「再試行」のボタンを出す（#41） */
  onRetry?: () => void;
  retrying?: boolean;
};

/**
 * 読み込みに失敗したときの表示のコンポーネントです。
 * 文言と、再試行の操作を出します。
 *
 * @param props - 文言・再試行の処理・再試行中か
 * @returns 描画する要素
 */
export function ErrorState({ message, onRetry, retrying }: ErrorStateProps) {
  return (
    <section role="alert" className="my-4 flex flex-col items-center gap-3 px-4 py-8 text-center">
      <span className="text-danger">
        <Icon name="cloud" size={40} strokeWidth={1.6} />
      </span>
      <p className="text-md">{message}</p>
      {onRetry && (
        <div className="mt-1 w-full max-w-[280px]">
          <Button label="再試行" icon="refresh" onClick={onRetry} busy={retrying} />
        </div>
      )}
    </section>
  );
}
