import { router } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

/** 起動画面を表示しておく時間（ミリ秒） */
const SPLASH_DURATION = 1000;

/**
 * 起動画面のロジック。一定時間たったらログイン画面に進む（タップすれば待たずに進む）。
 * 戻るで起動画面に戻らないよう、履歴を置き換える。
 */
export function useSplash() {
  const moved = useRef(false);

  const start = useCallback(() => {
    // 自動遷移とタップが重なっても、遷移は 1 回だけにする
    if (moved.current) return;
    moved.current = true;
    router.replace('/login');
  }, []);

  useEffect(() => {
    const timer = setTimeout(start, SPLASH_DURATION);
    return () => clearTimeout(timer);
  }, [start]);

  return { start };
}
