/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';

import { useRegistration } from '../hooks/useRegistration';

/**
 * 画像の撮影・選択が済んでいなければ、登録方法の選択に戻すコンポーネントです。
 *
 * 途中の画面を URL で直接開いた場合や、状態が失われた場合に備えます。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 */
export function RequirePhoto({ children }: { children: ReactNode }) {
  const { photos } = useRegistration();
  return photos.length > 0 ? children : <Redirect href="/items/new" />;
}
