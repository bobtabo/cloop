import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';

import { useRegistration } from '../hooks/useRegistration';

/**
 * 画像の撮影・選択が済んでいなければ、登録方法の選択に戻す。
 * 途中の画面を URL で直接開いた場合や、状態が失われた場合に備える。
 */
export function RequirePhoto({ children }: { children: ReactNode }) {
  const { photos } = useRegistration();
  return photos.length > 0 ? children : <Redirect href="/items/new" />;
}
