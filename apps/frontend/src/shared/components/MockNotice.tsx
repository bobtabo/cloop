/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { FlaskConical } from 'lucide-react';

/**
 * 画面がモック（仮のデータ）であることを知らせるコンポーネントです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function MockNotice() {
  return (
    <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-1.5 text-base text-amber-800">
      <FlaskConical className="size-5" aria-hidden />
      表示の確認用のモックです。データは仮のもので、操作は保存しません。
    </p>
  );
}
