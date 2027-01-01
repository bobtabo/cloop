/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ConsoleLayout } from '@/features/console';
import { PolicyScreen } from '@/features/content';

vi.mock('next/navigation', () => ({ usePathname: () => '/policy-terms', useRouter: () => ({ replace: vi.fn() }) }));

const renderPolicy = async (role: string, kind: 'terms' | 'privacy') => {
  const me = { name: '管理 太郎', avatar_url: null, role, status: 'active' };
  vi.stubGlobal(
    'fetch',
    vi.fn((request: Request) => {
      // ヘッダーの利用申請の件数は 0 件にする
      const body = request.url.includes('/admin/staffs?')
        ? { data: [], pager: { current_page: 1, last_page: 1, per_page: 1, total: 0 } }
        : me;
      return Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));
    }),
  );
  render(
    <ConsoleLayout>
      <PolicyScreen kind={kind} />
    </ConsoleLayout>,
  );
  await screen.findByRole('heading', { level: 1 });
};

describe('利用規約・プライバシーポリシー（モック）', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('Operator は下書きを編集できるが、公開できない', async () => {
    await renderPolicy('operator', 'terms');
    expect(screen.getByRole('heading', { name: '利用規約', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '公開する' })).toBeDisabled();
    expect(screen.getByText('公開は管理者（Administrator）だけができます。')).toBeInTheDocument();
  });

  it('Administrator は新しい版を作って公開し、前の版を過去の版にする', async () => {
    const user = userEvent.setup();
    await renderPolicy('administrator', 'privacy');
    await user.click(screen.getByRole('button', { name: '新しい版を作る' }));
    expect(screen.getByRole('status')).toHaveTextContent('第 3 版の下書きを作りました');
    await user.click(screen.getByRole('button', { name: '公開する' }));
    expect(screen.getByRole('status')).toHaveTextContent('公開しました');
    expect(screen.getAllByText('過去の版')).toHaveLength(2);
  });
});
