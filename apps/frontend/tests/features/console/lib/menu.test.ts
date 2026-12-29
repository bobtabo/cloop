/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { findPage, groupIdForPath } from '@/features/console';

describe('メニュー', () => {
  it('子のメニューの画面の見出しを返す', () => {
    expect(findPage('users')).toEqual({ title: 'ユーザー一覧', group: 'ユーザー管理' });
    expect(findPage('settings')).toEqual({ title: 'システム設定', group: 'システム管理' });
    expect(findPage('unknown')).toBeNull();
  });

  it('パスの画面を持つ親のメニューを返す', () => {
    expect(groupIdForPath('/brands')).toBe('masters');
    expect(groupIdForPath('/brands/')).toBe('masters');
    expect(groupIdForPath('/home')).toBeNull();
  });
});
