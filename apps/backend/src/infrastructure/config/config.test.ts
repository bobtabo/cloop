import { describe, expect, it, vi } from 'vitest';

import { ConfigError, loadConfig, parseConfig } from '.';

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

/** AWS の各環境に要る値（CloudFront・Gemini API）。 */
const aws = {
  GEMINI_API_KEY: 'gemini-key',
  GEMINI_MODEL: 'gemini-test-flash',
  CLOUDFRONT_DOMAIN: 'images.cloop.example.test',
  CLOUDFRONT_KEY_PAIR_ID: 'K123',
  CLOUDFRONT_PRIVATE_KEY: '-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----',
};

describe('parseConfig', () => {
  it('環境変数から設定を作る（既定値を補う）', () => {
    const config = parseConfig({ ...base, WEB_ORIGINS: 'http://localhost:3000, https://cloop.example.test' });
    expect(config).toMatchObject({
      appEnv: 'local',
      logLevel: 'debug',
      webOrigins: ['http://localhost:3000', 'https://cloop.example.test'],
      db: { host: '127.0.0.1', port: 3307, name: 'cloop', user: 'cloop', password: 'secret', tls: false },
      valkey: { host: '127.0.0.1', port: 6380, db: 0 },
      aws: { region: 'ap-northeast-1', endpointUrl: null, publicEndpointUrl: null, imagesBucket: 'cloop-images' },
      cloudFront: null,
      jobs: { maxReceiveCount: 3, leaseSeconds: 300 },
      authServerUrl: null,
      gemini: null,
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
      Promise.resolve({ DB_PASSWORD: 'from-secrets', AUTH_SERVER_URL: 'https://auth.example.test' }),
    );
    const config = await loadConfig(
      { ...base, SECRETS_ID: 'cloop/production', AWS_REGION: 'ap-northeast-1' },
      readSecret,
    );
    expect(readSecret).toHaveBeenCalledWith('cloop/production', 'ap-northeast-1');
    expect(config.db.password).toBe('from-secrets');
    expect(config.authServerUrl).toBe('https://auth.example.test');
  });

  it('SECRETS_ID が無ければ、Secrets Manager を読まない（ローカル）', async () => {
    const readSecret = vi.fn();
    await loadConfig(base, readSecret);
    expect(readSecret).not.toHaveBeenCalled();
  });
});
