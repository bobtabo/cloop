'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button, ConfirmDialog, useToast } from '@/shared/components';

import { useAuth } from '../hooks/AuthProvider';

/** ログアウトのボタン。確認のダイアログを出してからログアウトし、ログイン画面へ移る（#41）。 */
export function LogoutButton() {
  const { signOut } = useAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    try {
      await signOut();
      setOpen(false);
      showToast('ログアウトしました');
      router.replace('/login');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button label="ログアウト" icon="logout" variant="danger" onClick={() => setOpen(true)} />
      <ConfirmDialog
        open={open}
        title="ログアウト"
        message="ログアウトしますか？"
        confirmLabel="ログアウトする"
        busy={busy}
        onConfirm={() => void confirm()}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
