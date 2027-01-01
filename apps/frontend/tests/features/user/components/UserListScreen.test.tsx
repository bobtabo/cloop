/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { UserListScreen } from '@/features/user';

describe('ユーザー管理（モック）', () => {
  it('ニックネームで探し、利用状態で絞り込む', async () => {
    const user = userEvent.setup();
    render(<UserListScreen />);
    await user.type(screen.getByRole('searchbox', { name: '利用者を探す' }), 'はるか');
    expect(screen.getAllByRole('row')).toHaveLength(2);
    await user.clear(screen.getByRole('searchbox', { name: '利用者を探す' }));
    await user.click(screen.getByRole('button', { name: /利用停止/ }));
    expect(screen.getByRole('button', { name: 'spam_user_19' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'はるか' })).not.toBeInTheDocument();
  });

  it('詳細で、理由を入れて利用を停止し、操作の記録を出す', async () => {
    const user = userEvent.setup();
    render(<UserListScreen />);
    await user.click(screen.getByRole('button', { name: 'たくみ' }));
    const detail = screen.getByRole('dialog', { name: 'たくみ さんの詳細' });
    const submit = within(detail).getByRole('button', { name: '利用を停止する' });
    expect(submit).toBeDisabled();
    await user.type(within(detail).getByLabelText(/停止の理由/), '迷惑な行為のため。');
    await user.click(submit);
    expect(within(detail).getByRole('status')).toHaveTextContent('利用を停止しました');
    expect(within(detail).getByText('迷惑な行為のため。')).toBeInTheDocument();
    await user.click(within(detail).getByRole('button', { name: '停止を解除する' }));
    expect(within(detail).getByRole('button', { name: '利用を停止する' })).toBeInTheDocument();
  });
});
