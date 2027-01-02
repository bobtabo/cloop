/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { fakeAdminDeps } from '../../helpers/admin-fakes';
import { MemoryAnnouncementRepository, MemoryAnnouncementRevisionRepository } from '../../helpers/announcement-fakes';
import { fakeAuthDeps } from '../../helpers/auth-fakes';
import { MemoryImageStorage } from '../../helpers/fakes';
import { tinyJpeg } from '../../helpers/item-fakes';
import { MemoryPolicyVersionRepository } from '../../helpers/policy-fakes';
import { testApp } from '../../helpers/test-helpers';

const WEB_ORIGIN = 'https://web.example.test';
const CSRF = { 'X-Requested-With': 'XMLHttpRequest', Origin: WEB_ORIGIN };

const UPLOADED = 'uploads/admin/00000000-0000-4000-8000-000000000001.jpg';
// アップロードを通さずに一時領域に置くため、保存領域の ID は 1 番目になる
const SAVED = 'contents/00000000-0000-4000-8000-000000000001.jpg';

const bodyWith = (attrs: Record<string, unknown>) => ({
  type: 'doc',
  content: [
    { type: 'paragraph', content: [{ type: 'text', text: '本文です' }] },
    { type: 'image', attrs },
  ],
});

function setup() {
  const clock = { now: new Date('2026-06-01T00:00:00Z') };
  const now = () => clock.now;
  const admin = fakeAdminDeps();
  admin.accounts.add('adm@example.test', 'administrator', 'active');
  admin.accounts.add('ope@example.test', 'operator', 'active');
  admin.accounts.add('guest@example.test', 'guest', 'active');
  const imageStorage = new MemoryImageStorage();
  const { app } = testApp({
    auth: fakeAuthDeps(now),
    admin,
    announcements: new MemoryAnnouncementRepository(),
    announcementRevisions: new MemoryAnnouncementRevisionRepository(),
    policyVersions: new MemoryPolicyVersionRepository(),
    imageStorage,
    now,
  });
  const adminLogin = async (email: string) => {
    const response = await app.request('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: `code-${email}`,
        code_verifier: 'verifier',
        redirect_uri: 'http://localhost:3001/auth/callback',
        nonce: 'nonce',
      }),
    });
    return {
      Cookie: response.headers
        .getSetCookie()
        .map((cookie) => cookie.split(';')[0])
        .join('; '),
    };
  };
  const send = async (cookie: Record<string, string>, method: string, path: string, body?: unknown) =>
    app.request(`/api${path}`, {
      method,
      headers: { ...cookie, ...CSRF, 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return { app, clock, imageStorage, adminLogin, send };
}

describe('POST /api/admin/uploads/store', () => {
  it('管理サイトの一時領域へのアップロードの署名付き URL を返す', async () => {
    const { adminLogin, send, imageStorage } = setup();
    const response = await send(await adminLogin('ope@example.test'), 'POST', '/admin/uploads/store', {
      files: [{ content_type: 'image/jpeg' }],
    });
    expect(response.status).toBe(200);
    const json = (await response.json()) as { data: { image_key: string }[] };
    expect(json.data.map((upload) => upload.image_key)).toEqual([UPLOADED]);
    expect(imageStorage.posts.map((post) => post.key)).toEqual([UPLOADED]);
  });

  it('JPEG 以外は 400、guest は 403', async () => {
    const { adminLogin, send } = setup();
    const invalid = await send(await adminLogin('ope@example.test'), 'POST', '/admin/uploads/store', {
      files: [{ content_type: 'image/png' }],
    });
    expect(invalid.status).toBe(400);
    const guest = await send(await adminLogin('guest@example.test'), 'POST', '/admin/uploads/store', {
      files: [{ content_type: 'image/jpeg' }],
    });
    expect(guest.status).toBe(403);
  });
});

describe('お知らせの本文の画像', () => {
  it('保存すると非公開の保存領域に移し、管理サイトには署名付き URL を返す', async () => {
    const { adminLogin, send, imageStorage } = setup();
    imageStorage.objects.set(UPLOADED, { body: tinyJpeg, contentType: 'image/jpeg' });
    const response = await send(await adminLogin('ope@example.test'), 'POST', '/admin/announcements/store', {
      title: 'お知らせ',
      body: bodyWith({ key: UPLOADED, alt: '図' }),
      publish: false,
    });
    expect(response.status).toBe(200);
    const json = (await response.json()) as { body: { content: { attrs?: unknown }[] } };
    expect(json.body.content[1]!.attrs).toEqual({
      key: SAVED,
      alt: '図',
      title: null,
      src: `https://images.example.test/${SAVED}?expires=1800`,
    });
    expect(imageStorage.objects.has(SAVED)).toBe(true);
  });

  it('保存に失敗したら、保存領域に移した画像を消す', async () => {
    const { adminLogin, send, imageStorage } = setup();
    const cookie = await adminLogin('ope@example.test');
    await send(cookie, 'POST', '/admin/announcements/store', {
      title: 'お知らせ',
      body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '本文です' }] }] },
      publish: false,
    });
    imageStorage.objects.set(UPLOADED, { body: tinyJpeg, contentType: 'image/jpeg' });
    const response = await send(cookie, 'PUT', '/admin/announcements/1/update', {
      title: 'お知らせ',
      body: bodyWith({ key: UPLOADED }),
      publish: false,
      version: 9,
    });
    expect(response.status).toBe(409);
    expect([...imageStorage.objects.keys()].filter((key) => key.startsWith('contents/'))).toEqual([]);
  });

  it('一時領域に無い画像・保存していない key は 400（image_not_found）', async () => {
    const { adminLogin, send } = setup();
    const cookie = await adminLogin('ope@example.test');
    for (const key of [UPLOADED, 'contents/00000000-0000-4000-8000-000000000009.jpg']) {
      const response = await send(cookie, 'POST', '/admin/announcements/store', {
        title: 'お知らせ',
        body: bodyWith({ key }),
        publish: false,
      });
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ message: 'image_not_found' });
    }
  });

  it('下書き・公開前の画像は公開せず、公開中になると公開の場所に写して署名なしの URL を返す', async () => {
    const { app, clock, adminLogin, send, imageStorage } = setup();
    imageStorage.objects.set(UPLOADED, { body: tinyJpeg, contentType: 'image/jpeg' });
    const cookie = await adminLogin('ope@example.test');
    await send(cookie, 'POST', '/admin/announcements/store', {
      title: 'お知らせ',
      body: bodyWith({ key: UPLOADED }),
      publish: true,
      publish_start_at: '2026-06-02T09:00:00+09:00',
    });
    expect((await app.request('/api/announcements/1')).status).toBe(404);
    expect(imageStorage.objects.has(`public/${SAVED}`)).toBe(false);

    clock.now = new Date('2026-06-02T01:00:00Z');
    const response = await app.request('/api/announcements/1');
    expect(response.status).toBe(200);
    const json = (await response.json()) as { body: { content: { attrs?: unknown }[] } };
    expect(json.body.content[1]!.attrs).toEqual({
      src: `https://cdn.example.test/public/${SAVED}`,
      alt: null,
      title: null,
    });
    expect(imageStorage.objects.has(`public/${SAVED}`)).toBe(true);
  });

  it('下書きに戻すと、公開の場所に写した画像を消す', async () => {
    const { app, adminLogin, send, imageStorage } = setup();
    imageStorage.objects.set(UPLOADED, { body: tinyJpeg, contentType: 'image/jpeg' });
    const cookie = await adminLogin('ope@example.test');
    await send(cookie, 'POST', '/admin/announcements/store', {
      title: 'お知らせ',
      body: bodyWith({ key: UPLOADED }),
      publish: true,
    });
    await app.request('/api/announcements/1');
    expect(imageStorage.objects.has(`public/${SAVED}`)).toBe(true);

    const response = await send(cookie, 'PUT', '/admin/announcements/1/update', {
      title: 'お知らせ',
      body: bodyWith({ key: SAVED, src: 'https://images.example.test/x' }),
      publish: false,
      version: 0,
    });
    expect(response.status).toBe(200);
    expect(imageStorage.objects.has(`public/${SAVED}`)).toBe(false);
    expect(imageStorage.objects.has(SAVED)).toBe(true);
  });

  it('画像を写す間に下書きに戻されたら、写した画像を消して 404 にする', async () => {
    const { app, adminLogin, send, imageStorage } = setup();
    imageStorage.objects.set(UPLOADED, { body: tinyJpeg, contentType: 'image/jpeg' });
    const cookie = await adminLogin('ope@example.test');
    await send(cookie, 'POST', '/admin/announcements/store', {
      title: 'お知らせ',
      body: bodyWith({ key: UPLOADED }),
      publish: true,
    });
    // 公開の API が保存領域の画像を読むところで止める
    let release = () => {};
    let reached = () => {};
    const reading = new Promise<void>((resolve) => (reached = resolve));
    const gate = new Promise<void>((resolve) => (release = resolve));
    const read = imageStorage.read.bind(imageStorage);
    imageStorage.read = async (key: string) => {
      if (key === SAVED) {
        reached();
        await gate;
      }
      return read(key);
    };
    const pending = app.request('/api/announcements/1');
    await reading;
    const edited = await send(cookie, 'PUT', '/admin/announcements/1/update', {
      title: 'お知らせ',
      body: bodyWith({ key: SAVED }),
      publish: false,
      version: 0,
    });
    expect(edited.status).toBe(200);
    release();
    expect((await pending).status).toBe(404);
    expect(imageStorage.objects.has(`public/${SAVED}`)).toBe(false);
  });

  it('下書きに戻したときに画像を消せなくても、もう一度保存すると消し直す', async () => {
    const { app, adminLogin, send, imageStorage } = setup();
    imageStorage.objects.set(UPLOADED, { body: tinyJpeg, contentType: 'image/jpeg' });
    const cookie = await adminLogin('ope@example.test');
    await send(cookie, 'POST', '/admin/announcements/store', {
      title: 'お知らせ',
      body: bodyWith({ key: UPLOADED }),
      publish: true,
    });
    await app.request('/api/announcements/1');
    const remove = imageStorage.delete.bind(imageStorage);
    imageStorage.delete = () => Promise.reject(new Error('S3 に接続できない'));
    const draft = { title: 'お知らせ', body: bodyWith({ key: SAVED }), publish: false };
    expect((await send(cookie, 'PUT', '/admin/announcements/1/update', { ...draft, version: 0 })).status).toBe(500);
    expect(imageStorage.objects.has(`public/${SAVED}`)).toBe(true);

    imageStorage.delete = remove;
    expect((await send(cookie, 'PUT', '/admin/announcements/1/update', { ...draft, version: 1 })).status).toBe(200);
    expect(imageStorage.objects.has(`public/${SAVED}`)).toBe(false);
  });

  it('公開中のまま本文から外した画像は、公開の場所から消す', async () => {
    const { app, adminLogin, send, imageStorage } = setup();
    imageStorage.objects.set(UPLOADED, { body: tinyJpeg, contentType: 'image/jpeg' });
    const cookie = await adminLogin('ope@example.test');
    await send(cookie, 'POST', '/admin/announcements/store', {
      title: 'お知らせ',
      body: bodyWith({ key: UPLOADED }),
      publish: true,
    });
    await app.request('/api/announcements/1');
    const text = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '本文です' }] }] };
    await send(cookie, 'PUT', '/admin/announcements/1/update', {
      title: 'お知らせ',
      body: text,
      publish: true,
      version: 0,
    });
    expect(imageStorage.objects.has(`public/${SAVED}`)).toBe(false);

    // 残した画像は消さない
    await send(cookie, 'PUT', '/admin/announcements/1/update', {
      title: 'お知らせ',
      body: bodyWith({ key: SAVED }),
      publish: true,
      version: 1,
    });
    await app.request('/api/announcements/1');
    await send(cookie, 'PUT', '/admin/announcements/1/update', {
      title: 'お知らせ（改）',
      body: bodyWith({ key: SAVED }),
      publish: true,
      version: 2,
    });
    expect(imageStorage.objects.has(`public/${SAVED}`)).toBe(true);
  });

  it('公開予定に戻しても、公開の場所に写した画像を消す', async () => {
    const { app, adminLogin, send, imageStorage } = setup();
    imageStorage.objects.set(UPLOADED, { body: tinyJpeg, contentType: 'image/jpeg' });
    const cookie = await adminLogin('ope@example.test');
    await send(cookie, 'POST', '/admin/announcements/store', {
      title: 'お知らせ',
      body: bodyWith({ key: UPLOADED }),
      publish: true,
    });
    await app.request('/api/announcements/1');
    const response = await send(cookie, 'PUT', '/admin/announcements/1/update', {
      title: 'お知らせ',
      body: bodyWith({ key: SAVED }),
      publish: true,
      publish_start_at: '2026-06-03T09:00:00+09:00',
      version: 0,
    });
    expect(response.status).toBe(200);
    expect(imageStorage.objects.has(`public/${SAVED}`)).toBe(false);
  });
});
