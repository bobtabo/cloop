/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { directPathOf, groupIdForPath, MENU_GROUPS, requiredRoleForPath } from '@/features/console';

describe('メニュー', () => {
  it('子が 1 つのメニューは、その画面へ直接移るパスを返す', () => {
    const [users, contents] = MENU_GROUPS;
    expect(users && directPathOf(users)).toBe('/users');
    expect(contents && directPathOf(contents)).toBeNull();
    expect(
      directPathOf({ ...contents!, children: [{ slug: 'debug-slack', label: 'Slack 通知' }], submenu: true }),
    ).toBeNull();
  });

  it('パスの画面を持つ親のメニューを返す', () => {
    expect(groupIdForPath('/policy-terms')).toBe('contents');
    expect(groupIdForPath('/approval-history/')).toBe('accounts');
    expect(groupIdForPath('/home')).toBeNull();
  });

  it('デバッグの画面は、メニューに出さないときも Administrator だけにする', () => {
    expect(MENU_GROUPS.some((group) => group.id === 'debug')).toBe(false);
    expect(requiredRoleForPath('/debug-slack')).toBe('administrator');
  });
});
