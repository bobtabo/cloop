/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { StaffListScreen } from '@/features/staff';

describe('アカウント一覧（モック）', () => {
  it('自分自身の権限・利用状態は変えられない', () => {
    render(<StaffListScreen />);
    expect(screen.getByText('自分の権限・利用状態は変えられません。')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: '管理 太郎 さんの権限' })).not.toBeInTheDocument();
  });

  it('権限を変え、停止・解除し、拒否したアカウントを再申請できるようにする', async () => {
    const user = userEvent.setup();
    render(<StaffListScreen />);
    await user.selectOptions(screen.getByRole('combobox', { name: '運用 花子 さんの権限' }), 'administrator');
    expect(screen.getByRole('status')).toHaveTextContent('運用 花子 さんの権限を変えました');
    await user.click(screen.getByRole('button', { name: '停止を解除する' }));
    expect(screen.getByRole('status')).toHaveTextContent('保守 次郎 さんを再開しました');
    await user.click(screen.getByRole('button', { name: '再申請できるようにする' }));
    expect(screen.getByRole('status')).toHaveTextContent('外部 三郎 さんを再申請できるようにしました');
  });
});
