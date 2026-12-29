/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LoginScreen } from '@/features/auth';

describe('ログインの画面', () => {
  it('Google でログインだけを出し、ホームへ進む', () => {
    render(<LoginScreen />);
    expect(screen.getByRole('heading', { name: 'Admin Console' })).toBeInTheDocument();
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName('Google でログイン');
    expect(links[0]).toHaveAttribute('href', '/home');
    expect(screen.getByText('© 2026 cloop')).toBeInTheDocument();
  });
});
