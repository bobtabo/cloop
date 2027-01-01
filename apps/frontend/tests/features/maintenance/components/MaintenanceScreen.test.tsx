/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { MaintenanceScreen } from '@/features/maintenance';

describe('メンテナンス管理（モック）', () => {
  it('すぐに開始して、解除する', async () => {
    const user = userEvent.setup();
    render(<MaintenanceScreen />);
    expect(screen.getByText('通常どおり利用できます')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'すぐにメンテナンスを開始する' }));
    expect(screen.getByText('メンテナンス中', { selector: 'p' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'メンテナンスを解除する' }));
    expect(screen.getByRole('status')).toHaveTextContent('メンテナンスを解除しました');
  });

  it('日時と文言を入れて予約し、予約を取り消す', async () => {
    const user = userEvent.setup();
    render(<MaintenanceScreen />);
    await user.click(screen.getByRole('button', { name: '日時を決めて予約する' }));
    const submit = screen.getByRole('button', { name: '予約する' });
    expect(submit).toBeDisabled();
    await user.type(screen.getByLabelText('開始'), '2027-02-01T02:00');
    await user.type(screen.getByLabelText('終了'), '2027-02-01T03:00');
    await user.type(
      screen.getByLabelText('スマホアプリに出す文言', { selector: '#maintenance-message' }),
      '更新のため止めます。',
    );
    await user.click(submit);
    expect(screen.getByText(/2027\/02\/01 02:00/)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: '取り消す' })[0]!);
    expect(screen.getByRole('status')).toHaveTextContent('予約を取り消しました');
  });
});
