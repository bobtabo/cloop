/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LoginScreen } from '@/features/auth';

describe('ログインの画面', () => {
  it('Google でログインのボタンだけを出す', () => {
    render(<LoginScreen />);
    expect(screen.getByRole('heading', { name: 'Admin Console' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Google でログイン' })).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('© 2026 cloop')).toBeInTheDocument();
  });

  it('Google のクライアント ID が無ければ、ボタンを押せない', () => {
    render(<LoginScreen />);
    expect(screen.getByRole('button', { name: 'Google でログイン' })).toBeDisabled();
    expect(screen.getByText('Google のクライアント ID が設定されていません。')).toBeInTheDocument();
  });
});
