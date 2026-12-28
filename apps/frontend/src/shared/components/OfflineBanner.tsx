/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useOnline } from '../hooks/useOnline';
import { Icon } from './Icon';

/**
 * 通信が切れているあいだ、画面の上に「オフラインです」と出すコンポーネントです。
 * つながったら消します（#41）。
 *
 * @returns 描画する要素
 */
export function OfflineBanner() {
  const online = useOnline();
  return (
    <div role="status" aria-live="polite">
      {!online && (
        <p className="flex items-center justify-center gap-2 bg-toast px-4 py-2 text-sm font-bold text-text-on-primary">
          <Icon name="cloud" size={18} />
          オフラインです。つながると、操作できるようになります。
        </p>
      )}
    </div>
  );
}
