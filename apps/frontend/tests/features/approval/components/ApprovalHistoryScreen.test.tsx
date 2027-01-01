/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ApprovalHistoryScreen } from '@/features/approval';

describe('承認履歴（モック）', () => {
  it('結果で絞り込み、操作した場所を出す', async () => {
    const user = userEvent.setup();
    render(<ApprovalHistoryScreen />);
    expect(screen.getByText('最初の Administrator の登録')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '拒否' }));
    expect(screen.getAllByRole('row')).toHaveLength(2);
    expect(screen.getByText('外部 三郎')).toBeInTheDocument();
  });
});
