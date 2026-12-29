/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { MemoryManagementAccountRepository } from '../../../helpers/admin-fakes';

describe('ManagementAccount', () => {
  it('権限は guest < operator < administrator で、guest より上の操作は利用中のアカウントだけ', () => {
    const accounts = new MemoryManagementAccountRepository();
    const guest = accounts.add('guest@example.test');
    const operator = accounts.add('ope@example.test', 'operator', 'active');
    const administrator = accounts.add('boss@example.test', 'administrator', 'active');
    const suspended = accounts.add('stop@example.test', 'administrator', 'suspended');
    expect([guest.can('guest'), guest.can('operator')]).toEqual([true, false]);
    expect([operator.can('operator'), operator.can('administrator')]).toEqual([true, false]);
    expect(administrator.can('administrator')).toBe(true);
    expect([suspended.canLogin, suspended.can('guest')]).toEqual([false, false]);
  });
});
