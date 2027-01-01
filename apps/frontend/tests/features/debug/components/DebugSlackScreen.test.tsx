/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DebugSlackScreen } from '@/features/debug';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const staff = (id: number) => ({
  id,
  email: `debug-0000000${id}@example.com`,
  name: `デバッグ 0000000${id}`,
  avatar_url: null,
  role: 'guest',
  status: 'pending',
  last_login_at: '2027-01-01T10:00:00+09:00',
  created_at: `2027-01-01T10:00:0${id}+09:00`,
});

describe('デバッグ（Slack 通知）', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('押すたびにダミーのアカウントで利用申請し、登録したアカウントを新しい順に出す', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn<(request: Request) => Promise<Response>>();
    fetchMock.mockResolvedValueOnce(json(200, staff(1))).mockResolvedValueOnce(json(200, staff(2)));
    vi.stubGlobal('fetch', fetchMock);
    render(<DebugSlackScreen />);
    await user.click(screen.getByRole('button', { name: '利用申請する' }));
    await user.click(await screen.findByRole('button', { name: '利用申請する' }));
    const rows = await screen.findAllByRole('row');
    expect(rows[1]).toHaveTextContent('デバッグ 00000002');
    expect(rows[2]).toHaveTextContent('デバッグ 00000001');
    const request = fetchMock.mock.calls[0]?.[0];
    expect(request?.method).toBe('POST');
    expect(request?.url).toMatch(/\/admin\/debug\/staffs\/store$/);
  });

  it('使えないときは、失敗の文言を出す', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(json(404, { message: 'not_found' }))),
    );
    render(<DebugSlackScreen />);
    await user.click(screen.getByRole('button', { name: '利用申請する' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
