/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { isOffline } from '../../../src/shared/hooks/useOnline';

describe('isOffline', () => {
  it('つながっていない・インターネットに届かないと分かったときだけオフラインにする', () => {
    expect(isOffline({ isConnected: false, isInternetReachable: null })).toBe(true);
    expect(isOffline({ isConnected: true, isInternetReachable: false })).toBe(true);
    expect(isOffline({ isConnected: true, isInternetReachable: true })).toBe(false);
    // 起動直後など、まだ分からないときはオンラインとみなす
    expect(isOffline({ isConnected: null, isInternetReachable: null })).toBe(false);
  });
});
