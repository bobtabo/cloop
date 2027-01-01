/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { StaffListScreen } from '@/features/staff';

describe('アカウント一覧（モック）', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('自分自身の権限・利用状態は変えられない', () => {
    render(<StaffListScreen />);
    expect(screen.getByText('自分の権限の変更・削除はできません。')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: '管理 太郎 さんの権限' })).not.toBeInTheDocument();
  });

  it('権限を変え、アカウントを削除し、拒否したアカウントを再申請できるようにする', async () => {
    const user = userEvent.setup();
    render(<StaffListScreen />);
    await user.selectOptions(screen.getByRole('combobox', { name: '運用 花子 さんの権限' }), 'administrator');
    expect(screen.getByRole('status')).toHaveTextContent('運用 花子 さんの権限を変えました');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await user.click(within(screen.getByRole('row', { name: /保守 次郎/ })).getByRole('button', { name: '削除する' }));
    expect(screen.getByRole('status')).toHaveTextContent('保守 次郎 さんのアカウントを削除しました');
    expect(screen.queryByText('保守 次郎')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '再申請できるようにする' }));
    expect(screen.getByRole('status')).toHaveTextContent('外部 三郎 さんを再申請できるようにしました');
  });
});
