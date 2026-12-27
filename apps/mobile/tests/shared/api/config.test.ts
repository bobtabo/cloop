/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createApiFetch, isNgrokUrl } from '../../../src/shared/api/config';

describe('isNgrokUrl', () => {
  it('ngrok のドメインだけを ngrok とみなす', () => {
    expect(isNgrokUrl('https://abcd-1-2-3-4.ngrok-free.app/restapis/cloop/local/_user_request_/api')).toBe(true);
    expect(isNgrokUrl('https://example.ngrok.io/api')).toBe(true);
    expect(isNgrokUrl('https://apis.cloop.com/api')).toBe(false);
    expect(isNgrokUrl('https://ngrok.app.example.com/api')).toBe(false);
    expect(isNgrokUrl('not a url')).toBe(false);
  });
});

describe('createApiFetch', () => {
  it('ngrok の URL なら、警告ページを挟まないヘッダーを付ける', async () => {
    const fetch = jest.fn(async () => new Response('{}'));
    await createApiFetch('https://abcd.ngrok-free.app/api', fetch)('https://abcd.ngrok-free.app/api/auth/me', {
      headers: { Authorization: 'Bearer jwt-1' },
    });
    const request = (fetch.mock.calls[0] as unknown as [Request])[0];
    expect(request.headers.get('ngrok-skip-browser-warning')).toBe('1');
    expect(request.headers.get('Authorization')).toBe('Bearer jwt-1');
  });

  it('ほかの URL では、そのまま送る', async () => {
    const fetch = jest.fn(async () => new Response('{}'));
    await createApiFetch('https://apis.cloop.com/api', fetch)('https://apis.cloop.com/api/auth/me');
    expect(fetch).toHaveBeenCalledWith('https://apis.cloop.com/api/auth/me', undefined);
  });
});
