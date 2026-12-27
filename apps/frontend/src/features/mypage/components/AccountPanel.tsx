/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Provider } from '@cloop/shared';
import { useState } from 'react';

import { LogoutButton, ProviderButtons, useAuthorization } from '@/features/auth';
import { Button, ConfirmDialog, Dialog, DialogMessage, Panel } from '@/shared/components';

type AccountPanelProps = {
  /** 連携しているプロバイダー（退会の再認証に使えるもの）。 */
  linkedProviders: readonly Provider[];
};

/**
 * ログアウトと退会の操作のコンポーネントです（#41）。
 *
 * 退会は、確認のダイアログ → ソーシャルログインでの再認証 → 完了の表示 → ログイン画面、の順に進めます（#30）。
 * 再認証には、このアカウントに連携しているプロバイダーを選びます。
 *
 * @param props - 連携しているプロバイダー
 * @returns 描画する要素
 */
export function AccountPanel({ linkedProviders }: AccountPanelProps) {
  const [step, setStep] = useState<'none' | 'confirm' | 'reauthenticate'>('none');
  const { pending, authorize } = useAuthorization('withdraw', '/mypage');

  return (
    <Panel>
      <div className="flex flex-col gap-2.5 py-1.5">
        <LogoutButton />
        <Button label="退会（アカウントの削除）" icon="trash" variant="danger" onClick={() => setStep('confirm')} />
      </div>
      <ConfirmDialog
        open={step === 'confirm'}
        title="退会"
        message="アイテム・着用履歴・利用設定など、すべてのデータを削除します。元には戻せません。退会しますか？"
        confirmLabel="次へ"
        onConfirm={() => setStep('reauthenticate')}
        onClose={() => setStep('none')}
      />
      <Dialog open={step === 'reauthenticate'} title="本人確認" onClose={() => setStep('none')}>
        <DialogMessage>退会の前に、もう一度ログインして本人であることを確かめます。</DialogMessage>
        <div className="mt-3">
          <ProviderButtons
            providers={linkedProviders}
            labelOf={(provider) => `${Provider.label(provider)}で確かめて退会する`}
            pending={pending}
            onSelect={authorize}
          />
        </div>
      </Dialog>
    </Panel>
  );
}
