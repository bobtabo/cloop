/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Provider } from '@cloop/shared';

import { Button } from '@/shared/components';

import { isProviderAvailable } from '../lib/providers';

type ProviderButtonsProps = {
  /** 出すプロバイダー（省略するとすべて）。 */
  providers?: readonly Provider[];
  /** ボタンの文言（例: 「〇〇でログイン」）。 */
  labelOf: (provider: Provider) => string;
  /** 認可画面へ移っている途中のプロバイダー。 */
  pending: Provider | null;
  onSelect: (provider: Provider) => void;
};

/**
 * ソーシャルログインのプロバイダーを選ぶボタンの一覧のコンポーネントです。
 * その環境で使えないプロバイダーは押せなくします。
 *
 * @param props - 出すプロバイダー・文言・移っている途中のプロバイダー・選んだときの処理
 * @returns 描画する要素
 */
export function ProviderButtons({ providers = Provider.codes, labelOf, pending, onSelect }: ProviderButtonsProps) {
  return (
    <div className="flex w-full flex-col gap-2.5">
      {providers.map((provider) => (
        <Button
          key={provider}
          label={labelOf(provider)}
          submit
          busy={pending === provider}
          disabled={(pending !== null && pending !== provider) || !isProviderAvailable(provider)}
          onClick={() => onSelect(provider)}
        />
      ))}
    </div>
  );
}
