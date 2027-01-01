/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { AnnouncementListScreen } from '@/features/content';

describe('お知らせ（モック）', () => {
  it('公開の状態で絞り込み、編集の画面を開いて保存する', async () => {
    const user = userEvent.setup();
    render(<AnnouncementListScreen />);
    await user.click(screen.getByRole('button', { name: /下書き/ }));
    expect(screen.getAllByRole('row')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: '利用規約を改定します（2027 年 2 月 1 日から）' }));
    expect(screen.getByRole('heading', { name: 'お知らせを編集', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: '本文の書式' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '下書きを保存' }));
    expect(screen.getByRole('status')).toHaveTextContent('下書きを保存しました');
  });

  it('新しく作る画面を開き、一覧へ戻る', async () => {
    const user = userEvent.setup();
    render(<AnnouncementListScreen />);
    await user.click(screen.getByRole('button', { name: 'お知らせを作る' }));
    expect(screen.getByRole('heading', { name: 'お知らせを作る', level: 1 })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'お知らせの一覧へ戻る' }));
    expect(screen.getByRole('heading', { name: 'お知らせ', level: 1 })).toBeInTheDocument();
  });
});
