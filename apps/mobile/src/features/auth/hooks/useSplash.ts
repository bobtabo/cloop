import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { useAuth } from './AuthSessionProvider';

/** 起動画面を表示しておく時間（ミリ秒） */
const SPLASH_DURATION = 1000;

/** ログインの状態を確かめられなかったときの文言。 */
export const UNAVAILABLE_MESSAGE =
  'ログインの状態を確かめられませんでした。電波の状態を確認して、もう一度お試しください。';

/**
 * 起動画面のロジック。一定時間たち（タップすれば待たずに）、ログインの状態が分かったら進む。
 * ログイン中ならホーム、そうでなければログイン画面へ。戻るで起動画面に戻らないよう、履歴を置き換える。
 * ログインの状態を確かめられなかったとき（通信の失敗・5xx）は、再試行の操作を出す。
 */
export function useSplash() {
  const { status, restore } = useAuth();
  const [waited, setWaited] = useState(false);
  // 自動遷移とタップが重なっても、遷移は 1 回だけにする
  const moved = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), SPLASH_DURATION);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!waited || moved.current) return;
    if (status === 'authenticated' || status === 'unauthenticated') {
      moved.current = true;
      router.replace(status === 'authenticated' ? '/home' : '/login');
    }
  }, [waited, status]);

  return {
    start: () => setWaited(true),
    unavailable: waited && status === 'unavailable',
    retry: () => void restore(),
  };
}
