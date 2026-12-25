'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { Spinner } from '@/shared/components';

/** 入り口。ホームへ移る（ログインしていなければ、ホームからログイン画面へ移る）。 */
export default function Index() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/home');
  }, [router]);
  return (
    <div className="flex justify-center py-16">
      <Spinner label="読み込み中" />
    </div>
  );
}
