/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApprovalScreen } from '@/features/approval';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const account = (id: number, name: string | null) => ({
  id,
  email: `user${id}@example.test`,
  name,
  avatar_url: null,
  role: 'guest',
  status: 'pending',
  created_at: '2026-06-01T09:05:00+09:00',
  last_login_at: '2026-06-01T09:05:00+09:00',
});

const fetchMock = vi.fn<(request: Request) => Promise<Response>>();
let pending = [account(3, '新人 花子'), account(4, null)];
let decideResponse = () => json(200, { ...account(3, '新人 花子'), role: 'operator', status: 'active' });

describe('利用申請', () => {
  beforeEach(() => {
    pending = [account(3, '新人 花子'), account(4, null)];
    decideResponse = () => json(200, { ...account(3, '新人 花子'), role: 'operator', status: 'active' });
    fetchMock.mockReset();
    fetchMock.mockImplementation((request) => {
      if (request.method === 'GET') {
        return Promise.resolve(
          json(200, { data: pending, pager: { current_page: 1, last_page: 1, per_page: 20, total: pending.length } }),
        );
      }
      pending = pending.slice(1);
      return Promise.resolve(decideResponse());
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('利用申請中のアカウントを出し、承認すると知らせて読み込み直す', async () => {
    const user = userEvent.setup();
    render(<ApprovalScreen />);
    const table = await screen.findByRole('table');
    expect(within(table).getByText('新人 花子')).toBeInTheDocument();
    expect(within(table).getByText('（名前なし）')).toBeInTheDocument();
    expect(within(table).getAllByText('2026/06/01 09:05')).toHaveLength(2);
    expect(new URL(fetchMock.mock.calls[0]![0].url).searchParams.get('status')).toBe('pending');

    await user.click(screen.getByRole('button', { name: '新人 花子 さんを承認' }));
    expect(await screen.findByText('新人 花子 さんの利用申請を承認しました。')).toBeInTheDocument();
    const store = fetchMock.mock.calls.map(([request]) => request).find((request) => request.method === 'POST')!;
    expect(new URL(store.url).pathname).toBe('/api/admin/accounts/3/approvals/store');
    expect(await store.json()).toEqual({ result: 'approved' });
    await vi.waitFor(() => expect(screen.queryByText('新人 花子')).not.toBeInTheDocument());
  });

  it('拒否は確かめてから行い、決まった申請は文言で知らせる', async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    decideResponse = () => json(409, { message: 'already_decided' });
    render(<ApprovalScreen />);
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: '新人 花子 さんを拒否' }));
    expect(fetchMock.mock.calls.some(([request]) => request.method === 'POST')).toBe(false);
    await user.click(screen.getByRole('button', { name: '新人 花子 さんを拒否' }));
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(await screen.findByRole('alert')).toHaveTextContent('この利用申請は、すでに承認または拒否されています。');
  });

  it('利用申請が無ければ、そのことを出す', async () => {
    pending = [];
    render(<ApprovalScreen />);
    expect(await screen.findByText('利用申請はありません。')).toBeInTheDocument();
  });
});
