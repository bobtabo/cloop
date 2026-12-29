/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ConsoleLayout } from '@/features/console';
import { HomeScreen } from '@/features/home';

vi.mock('next/navigation', () => ({ usePathname: () => '/home', useRouter: () => ({ replace: vi.fn() }) }));

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const renderHome = (me: Record<string, unknown>) => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(json(200, me))),
  );
  render(
    <ConsoleLayout>
      <HomeScreen />
    </ConsoleLayout>,
  );
};

describe('ホーム', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('利用申請中のアカウントには、承認を待っていることを知らせる', async () => {
    renderHome({ name: '新人', avatar_url: null, role: 'guest', status: 'pending' });
    expect(await screen.findByText('利用申請中です。')).toBeInTheDocument();
    expect(screen.queryByText('おかえりなさい。')).not.toBeInTheDocument();
  });

  it('利用中のアカウントには、おかえりなさいと出す', async () => {
    renderHome({ name: '管理 太郎', avatar_url: null, role: 'operator', status: 'active' });
    expect(await screen.findByText('おかえりなさい。')).toBeInTheDocument();
  });
});
