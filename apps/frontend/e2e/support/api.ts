import type { Page, Route } from '@playwright/test';

/** API の応答の差し替え（#52）。バックエンドを起動せず、OpenAPI に沿った決まった応答を返す。 */
export type ApiHandler = (route: Route) => Promise<void> | void;

export type MockApiOptions = {
  /** ログイン済みから始める（ソーシャルログインの画面は通らない。#52） */
  loggedIn?: boolean;
  /** 操作ごとの応答の上書き（キーは「メソッド パス」。例：GET /auth/me） */
  handlers?: Record<string, ApiHandler>;
};

/** ログイン中のユーザー（GET /auth/me の応答）。 */
export const ME = { login_provider: 'google', avatar_url: null };

export const json = (route: Route, status: number, body: unknown) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

/** API の呼び出しを記録しながら差し替える。差し替えの無い操作は 404 にし、呼ばれたことを記録に残す。 */
export async function mockApi(page: Page, { loggedIn = true, handlers = {} }: MockApiOptions = {}) {
  const calls: string[] = [];
  const defaults: Record<string, ApiHandler> = {
    'GET /auth/me': (route) => (loggedIn ? json(route, 200, ME) : json(route, 401, { message: 'unauthenticated' })),
    'POST /auth/logout': (route) => json(route, 200, { message: 'SUCCESS' }),
  };
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const key = `${request.method()} ${new URL(request.url()).pathname.replace(/^\/api/, '')}`;
    calls.push(key);
    const handler = handlers[key] ?? defaults[key];
    if (handler) await handler(route);
    else await json(route, 404, { message: 'not_found' });
  });
  return { calls };
}
