/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import Link from 'next/link';

import { Button, Icon } from '@/shared/components';

type CompleteStepProps = {
  count: number;
  onContinue: () => void;
};

/**
 * 登録完了のコンポーネントです（#41）。
 *
 * @param props - 登録した件数・続けて登録する処理
 * @returns 描画する要素
 */
export function CompleteStep({ count, onContinue }: CompleteStepProps) {
  return (
    <section className="flex flex-col items-center gap-4 pt-10 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-green-soft text-green">
        <Icon name="check" size={44} strokeWidth={2.4} />
      </span>
      <h2 className="text-xxl font-extrabold">{count} 件のアイテムを登録しました</h2>
      <Link
        href="/closet"
        className="flex min-h-[54px] w-full items-center justify-center rounded-full border border-primary-gradient-end bg-linear-to-b from-primary-gradient-start to-primary-gradient-end text-xl font-extrabold text-text-on-primary shadow-card"
      >
        クローゼットを見る
      </Link>
      <Button label="続けて登録する" icon="plus" onClick={onContinue} />
    </section>
  );
}
