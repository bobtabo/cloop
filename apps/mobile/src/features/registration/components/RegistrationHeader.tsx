/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ScreenHeader } from '@/shared/components';

/**
 * アイテム登録の各画面のヘッダー（戻る・画面名）のコンポーネントです。
 *
 * @param props - 戻るときの処理
 * @returns 描画する要素
 */
export function RegistrationHeader({ onBack }: { onBack: () => void }) {
  return <ScreenHeader title="アイテム登録" onBack={onBack} />;
}
