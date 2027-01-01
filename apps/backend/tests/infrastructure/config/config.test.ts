/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it, vi } from 'vitest';

import { ConfigError, loadConfig, parseConfig } from '../../../src/infrastructure/config';

const base = {
  DB_HOST: '127.0.0.1',
  DB_PORT: '3307',
  DB_NAME: 'cloop',
  DB_USER: 'cloop',
  DB_PASSWORD: 'secret',
  VALKEY_HOST: '127.0.0.1',
  VALKEY_PORT: '6380',
  S3_IMAGES_BUCKET: 'cloop-images',
  SQS_JOBS_URL: 'http://localhost:4567/000000000000/cloop-jobs',
};

/** AWS の各環境に要る値（CloudFront・Gemini API・認可サーバー・ソーシャルログイン）。 */
const aws = {
  AUTH_SERVER_URL: 'https://auth.example.test',
  AUTH_CLIENT_IDENTIFIER: 'cloop',
  AUTH_CLIENT_TOKEN: 'client-token',
  GOOGLE_WEB_CLIENT_ID: 'google-web',
  GOOGLE_WEB_CLIENT_SECRET: 'google-secret',
  GOOGLE_ADMIN_CLIENT_ID: 'google-admin',
  GOOGLE_ADMIN_CLIENT_SECRET: 'google-admin-secret',
  LINE_CHANNEL_ID: '1234567890',
  LINE_CHANNEL_SECRET: 'line-secret',
  AMAZON_CLIENT_ID: 'amzn1.application-oa2-client.test',
  AMAZON_CLIENT_SECRET: 'amazon-secret',
  GEMINI_API_KEY: 'gemini-key',
  GEMINI_MODEL: 'gemini-test-flash',
  RAKUTEN_APPLICATION_ID: 'rakuten-app',
  RAKUTEN_ACCESS_KEY: 'rakuten-key',
  RAKUTEN_ORIGIN: 'https://cloop.example.test',
  YAHOO_CLIENT_ID: 'yahoo-client',
  CLOUDFRONT_DOMAIN: 'images.cloop.example.test',
  CLOUDFRONT_KEY_PAIR_ID: 'K123',
  CLOUDFRONT_PRIVATE_KEY: '-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----',
};

describe('parseConfig', () => {
  it('環境変数から設定を作る（既定値を補う）', () => {
    const config = parseConfig({ ...base, WEB_ORIGINS: 'http://localhost:3001, https://cloop.example.test' });
    expect(config).toMatchObject({
      appEnv: 'local',
      logLevel: 'debug',
      webOrigins: ['http://localhost:3001', 'https://cloop.example.test'],
      db: { host: '127.0.0.1', port: 3307, name: 'cloop', user: 'cloop', password: 'secret', tls: false },
      valkey: { host: '127.0.0.1', port: 6380, db: 0 },
      aws: { region: 'ap-northeast-1', endpointUrl: null, publicEndpointUrl: null, imagesBucket: 'cloop-images' },
      cloudFront: null,
      jobs: { maxReceiveCount: 3, leaseSeconds: 300 },
      authServer: null,
      socialLogin: { google: null, line: null, amazon: null },
      adminGoogle: null,
      adminDebug: false,
      slack: null,
      gemini: null,
      productSearch: { rakuten: null, yahoo: null, timeoutMs: 6_000 },
    });
  });

  it('Gemini API はキーがあればモデル名が要り、AWS の環境はキーが要る（ローカルはキーが無ければ偽物を使う）', () => {
    expect(parseConfig({ ...base, GEMINI_API_KEY: 'key', GEMINI_MODEL: 'gemini-test-flash' }).gemini).toEqual({
      apiKey: 'key',
      model: 'gemini-test-flash',
      timeoutMs: 60_000,
    });
    expect(
      parseConfig({ ...base, GEMINI_API_KEY: 'key', GEMINI_MODEL: 'm', GEMINI_TIMEOUT_MS: '30000' }).gemini?.timeoutMs,
    ).toBe(30_000);
    expect(() => parseConfig({ ...base, GEMINI_API_KEY: 'key' })).toThrow('GEMINI_MODEL がありません');
    const { GEMINI_API_KEY: _key, ...withoutKey } = aws;
    expect(() => parseConfig({ ...base, ...withoutKey, APP_ENV: 'production' })).toThrow('GEMINI_API_KEY がありません');
  });

  it('商品検索はキーがあれば使い、AWS の環境はキーが要る（ローカルはキーが無いサービスに偽物を使う）', () => {
    const rakuten = { RAKUTEN_APPLICATION_ID: 'app', RAKUTEN_ACCESS_KEY: 'key', RAKUTEN_ORIGIN: 'https://cloop.com' };
    expect(parseConfig({ ...base, ...rakuten, PRODUCT_SEARCH_TIMEOUT_MS: '5000' }).productSearch).toEqual({
      rakuten: { applicationId: 'app', accessKey: 'key', origin: 'https://cloop.com' },
      yahoo: null,
      timeoutMs: 5_000,
    });
    expect(parseConfig({ ...base, YAHOO_CLIENT_ID: 'client' }).productSearch.yahoo).toEqual({ clientId: 'client' });
    expect(() => parseConfig({ ...base, RAKUTEN_APPLICATION_ID: 'app' })).toThrow('RAKUTEN_ACCESS_KEY');
    expect(() => parseConfig({ ...base, ...rakuten, RAKUTEN_ORIGIN: 'https://cloop.com/' })).toThrow('RAKUTEN_ORIGIN');
    const { YAHOO_CLIENT_ID: _yahoo, ...withoutYahoo } = aws;
    expect(() => parseConfig({ ...base, ...withoutYahoo, APP_ENV: 'production' })).toThrow(
      'YAHOO_CLIENT_ID がありません',
    );
  });

  it('認可サーバー・ソーシャルログインは、組ごとにすべて指定し、AWS の環境は必須', () => {
    const config = parseConfig({ ...base, ...aws, GOOGLE_IOS_CLIENT_ID: 'google-ios' });
    expect(config.authServer).toEqual({
      baseUrl: 'https://auth.example.test',
      clientIdentifier: 'cloop',
      accessToken: 'client-token',
    });
    expect(config.socialLogin).toEqual({
      google: {
        web: { clientId: 'google-web', clientSecret: 'google-secret' },
        iosClientId: 'google-ios',
        androidClientId: null,
      },
      line: { channelId: '1234567890', channelSecret: 'line-secret' },
      amazon: { clientId: 'amzn1.application-oa2-client.test', clientSecret: 'amazon-secret' },
    });
    // ローカルは URL だけ（pnpm local:auth が書き込む）なら設定なし、AWS の環境は揃っていなければ誤り
    expect(parseConfig({ ...base, AUTH_SERVER_URL: 'https://auth.example.test' }).authServer).toBeNull();
    const { AUTH_CLIENT_TOKEN: _token, ...withoutToken } = aws;
    expect(() => parseConfig({ ...base, ...withoutToken, APP_ENV: 'production' })).toThrow(
      'AUTH_CLIENT_TOKEN がありません（認可サーバーの設定はすべて指定してください）',
    );
    expect(() => parseConfig({ ...base, LINE_CHANNEL_ID: '1' })).toThrow('LINE_CHANNEL_SECRET がありません');
    expect(() => parseConfig({ ...base, GOOGLE_IOS_CLIENT_ID: 'google-ios' })).toThrow(
      'スマホのクライアント ID だけは指定できません',
    );
    const { AMAZON_CLIENT_ID: _id, AMAZON_CLIENT_SECRET: _secret, ...withoutAmazon } = aws;
    expect(() => parseConfig({ ...base, ...withoutAmazon, APP_ENV: 'production' })).toThrow(
      'AMAZON_CLIENT_ID・AMAZON_CLIENT_SECRET がありません',
    );
  });

  it('デバッグのメニューは、ローカル・テストだけで有効にでき、AWS の環境で有効にすると起動で止める', () => {
    expect(parseConfig({ ...base, ADMIN_DEBUG: 'true' }).adminDebug).toBe(true);
    expect(() => parseConfig({ ...base, ...aws, APP_ENV: 'production', ADMIN_DEBUG: 'true' })).toThrow(
      'ADMIN_DEBUG は、ローカル・テストだけで true にできます',
    );
  });

  it('管理サイトの Google のクライアントは AWS の環境で必須、Slack App はどの環境でも省ける（組ごとにすべて指定）', () => {
    const config = parseConfig({
      ...base,
      ...aws,
      SLACK_BOT_TOKEN: 'xoxb-1',
      SLACK_SIGNING_SECRET: 'slack-secret',
      SLACK_APPROVAL_CHANNEL_ID: 'C1',
    });
    expect(config.adminGoogle).toEqual({ clientId: 'google-admin', clientSecret: 'google-admin-secret' });
    expect(config.slack).toEqual({ botToken: 'xoxb-1', signingSecret: 'slack-secret', approvalChannelId: 'C1' });
    expect(parseConfig({ ...base, ...aws, APP_ENV: 'production' }).slack).toBeNull();
    const { GOOGLE_ADMIN_CLIENT_ID: _id, GOOGLE_ADMIN_CLIENT_SECRET: _secret, ...withoutAdmin } = aws;
    expect(() => parseConfig({ ...base, ...withoutAdmin, APP_ENV: 'production' })).toThrow(
      'GOOGLE_ADMIN_CLIENT_ID・GOOGLE_ADMIN_CLIENT_SECRET がありません',
    );
    expect(() => parseConfig({ ...base, SLACK_BOT_TOKEN: 'xoxb-1' })).toThrow(
      'SLACK_SIGNING_SECRET・SLACK_APPROVAL_CHANNEL_ID がありません',
    );
  });

  it('AWS の環境は CloudFront の設定が要る（改行の \\n は改行に直す）', () => {
    expect(() => parseConfig({ ...base, APP_ENV: 'production' })).toThrow(
      'CLOUDFRONT_DOMAIN・CLOUDFRONT_KEY_PAIR_ID・CLOUDFRONT_PRIVATE_KEY がありません',
    );
    expect(() => parseConfig({ ...base, CLOUDFRONT_DOMAIN: 'images.cloop.example.test' })).toThrow(
      'CLOUDFRONT_KEY_PAIR_ID・CLOUDFRONT_PRIVATE_KEY がありません',
    );
    expect(parseConfig({ ...base, ...aws, APP_ENV: 'production' }).cloudFront).toEqual({
      domain: 'images.cloop.example.test',
      keyPairId: 'K123',
      privateKey: '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----',
    });
  });

  it('SQS_MAX_RECEIVE_COUNT は 1 以上の整数', () => {
    expect(parseConfig({ ...base, SQS_MAX_RECEIVE_COUNT: '5' }).jobs.maxReceiveCount).toBe(5);
    expect(() => parseConfig({ ...base, SQS_MAX_RECEIVE_COUNT: '0' })).toThrow('SQS_MAX_RECEIVE_COUNT');
  });

  it('AWS の環境は、DB を TLS で接続するのを既定にする', () => {
    expect(parseConfig({ ...base, ...aws, APP_ENV: 'staging' }).db.tls).toBe(true);
    expect(parseConfig({ ...base, ...aws, APP_ENV: 'staging', DB_TLS: 'false' }).db.tls).toBe(false);
  });

  it('AWS の環境のログレベルの既定は info', () => {
    expect(parseConfig({ ...base, ...aws, APP_ENV: 'production' }).logLevel).toBe('info');
    expect(parseConfig({ ...base, ...aws, APP_ENV: 'production', LOG_LEVEL: 'warn' }).logLevel).toBe('warn');
  });

  it('足りない値・誤った値は、まとめて知らせる', () => {
    let error: unknown;
    try {
      parseConfig({
        ...base,
        DB_HOST: '',
        DB_PORT: '99999',
        APP_ENV: 'prod',
        WEB_ORIGINS: 'https://cloop.example.test/, *',
      });
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(ConfigError);
    expect((error as ConfigError).problems).toEqual([
      'APP_ENV は local・develop・staging・production・test のどれかにしてください',
      'WEB_ORIGINS の https://cloop.example.test/ はオリジン（例：https://cloop.com）にしてください',
      'WEB_ORIGINS の * はオリジン（例：https://cloop.com）にしてください',
      'DB_HOST がありません',
      'DB_PORT はポート番号（1〜65535）にしてください',
    ]);
  });
});

describe('loadConfig', () => {
  it('SECRETS_ID があれば、Secrets Manager の値を重ねる', async () => {
    const readSecret = vi.fn(() =>
      Promise.resolve({
        DB_PASSWORD: 'from-secrets',
        AUTH_SERVER_URL: 'https://auth.example.test',
        AUTH_CLIENT_IDENTIFIER: 'cloop',
        AUTH_CLIENT_TOKEN: 'client-token',
      }),
    );
    const config = await loadConfig(
      { ...base, SECRETS_ID: 'cloop/production', AWS_REGION: 'ap-northeast-1' },
      readSecret,
    );
    expect(readSecret).toHaveBeenCalledWith('cloop/production', 'ap-northeast-1');
    expect(config.db.password).toBe('from-secrets');
    expect(config.authServer?.accessToken).toBe('client-token');
  });

  it('SECRETS_ID が無ければ、Secrets Manager を読まない（ローカル）', async () => {
    const readSecret = vi.fn();
    await loadConfig(base, readSecret);
    expect(readSecret).not.toHaveBeenCalled();
  });
});
