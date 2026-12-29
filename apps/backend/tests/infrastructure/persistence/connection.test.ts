/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { parseConfig } from '../../../src/infrastructure/config';
import { connectionConfigFromEnv } from '../../../src/infrastructure/persistence/connection';

describe('connectionConfigFromEnv', () => {
  it('TLS の既定は、アプリの設定（parseConfig）と同じ（AWS の各環境は TLS）', () => {
    expect(connectionConfigFromEnv({ APP_ENV: 'local' }).tls).toBe(false);
    expect(connectionConfigFromEnv({ APP_ENV: 'test' }).tls).toBe(false);
    expect(connectionConfigFromEnv({}).tls).toBe(false);
    for (const appEnv of ['develop', 'staging', 'production']) {
      expect(connectionConfigFromEnv({ APP_ENV: appEnv }).tls).toBe(true);
    }
  });

  it('DB_TLS を指定したら、それに従う', () => {
    expect(connectionConfigFromEnv({ APP_ENV: 'production', DB_TLS: 'false' }).tls).toBe(false);
    expect(connectionConfigFromEnv({ APP_ENV: 'local', DB_TLS: 'true' }).tls).toBe(true);
  });

  it('アプリの設定と同じ値になる', () => {
    const base = {
      DB_HOST: 'db',
      DB_NAME: 'cloop',
      DB_USER: 'cloop',
      DB_PASSWORD: 'secret',
      VALKEY_HOST: 'valkey',
      S3_IMAGES_BUCKET: 'cloop-images',
      SQS_JOBS_URL: 'https://sqs.ap-northeast-1.amazonaws.com/000000000000/cloop-jobs',
      CLOUDFRONT_DOMAIN: 'images.cloop.example.test',
      CLOUDFRONT_KEY_PAIR_ID: 'K123',
      CLOUDFRONT_PRIVATE_KEY: 'key',
      GEMINI_API_KEY: 'gemini-key',
      RAKUTEN_APPLICATION_ID: 'rakuten-app',
      RAKUTEN_ACCESS_KEY: 'rakuten-key',
      RAKUTEN_ORIGIN: 'https://cloop.example.test',
      YAHOO_CLIENT_ID: 'yahoo-client',
      GEMINI_MODEL: 'gemini-test-flash',
      AUTH_SERVER_URL: 'https://auth.example.test',
      AUTH_CLIENT_IDENTIFIER: 'cloop',
      AUTH_CLIENT_TOKEN: 'client-token',
      GOOGLE_WEB_CLIENT_ID: 'google-web',
      GOOGLE_WEB_CLIENT_SECRET: 'google-secret',
      GOOGLE_ADMIN_CLIENT_ID: 'google-admin',
      GOOGLE_ADMIN_CLIENT_SECRET: 'google-admin-secret',
      LINE_CHANNEL_ID: '1234567890',
      LINE_CHANNEL_SECRET: 'line-secret',
      AMAZON_CLIENT_ID: 'amazon',
      AMAZON_CLIENT_SECRET: 'amazon-secret',
    };
    for (const APP_ENV of ['local', 'test', 'develop', 'staging', 'production']) {
      for (const DB_TLS of [undefined, 'true', 'false']) {
        const env = { ...base, APP_ENV, ...(DB_TLS ? { DB_TLS } : {}) };
        expect(connectionConfigFromEnv(env).tls).toBe(parseConfig(env).db.tls);
      }
    }
  });
});
