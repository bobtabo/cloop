/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { APP_ENVS, type Config, type EnvSource } from './config';
import { ConfigError } from './config-error';

const LOG_LEVELS = ['debug', 'info', 'warn', 'error'] as const;

/**
 * スキーム・ホスト・ポートだけの URL かを判定します。
 *
 * @param value - URL
 * @returns オリジンなら true
 */
const isOrigin = (value: string): boolean => {
  try {
    return new URL(value).origin === value;
  } catch {
    return false;
  }
};

/**
 * 環境変数から設定を作ります（#14・#29）。
 * ローカルは `.env`（tsx の --env-file・Terraform の Lambda の環境変数）、AWS は Secrets Manager の値を重ねて渡します（loadConfig）。
 *
 * @param env - 環境変数
 * @returns 設定
 * @throws ConfigError 足りない値・誤った値があるとき（まとめて知らせる）
 */
export function parseConfig(env: EnvSource): Config {
  const problems: string[] = [];

  const text = (name: string, fallback?: string): string => {
    const value = env[name]?.trim();
    if (value) return value;
    if (fallback !== undefined) return fallback;
    problems.push(`${name} がありません`);
    return '';
  };
  const optional = (name: string): string | null => env[name]?.trim() || null;
  const port = (name: string, fallback?: number): number => {
    const raw = env[name]?.trim();
    if (!raw) {
      if (fallback !== undefined) return fallback;
      problems.push(`${name} がありません`);
      return 0;
    }
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 1 || value > 65535) {
      problems.push(`${name} はポート番号（1〜65535）にしてください`);
    }
    return value;
  };
  const flag = (name: string, fallback: boolean): boolean => {
    const raw = env[name]?.trim();
    if (!raw) return fallback;
    if (raw === 'true' || raw === 'false') return raw === 'true';
    problems.push(`${name} は true か false にしてください`);
    return fallback;
  };
  const valkeyDb = (): number => {
    const raw = env.VALKEY_DB?.trim();
    if (!raw) return 0;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 0 || value > 15) {
      problems.push('VALKEY_DB は 0〜15 の整数にしてください');
      return 0;
    }
    return value;
  };
  const oneOf = <T extends string>(name: string, values: readonly T[], fallback: T): T => {
    const raw = env[name]?.trim();
    if (!raw) return fallback;
    if ((values as readonly string[]).includes(raw)) return raw as T;
    problems.push(`${name} は ${values.join('・')} のどれかにしてください`);
    return fallback;
  };

  const positiveInt = (name: string, fallback: number): number => {
    const raw = env[name]?.trim();
    if (!raw) return fallback;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 1) {
      problems.push(`${name} は 1 以上の整数にしてください`);
      return fallback;
    }
    return value;
  };

  const appEnv = oneOf('APP_ENV', APP_ENVS, 'local');
  const cloudFront = (): Config['cloudFront'] => {
    const names = ['CLOUDFRONT_DOMAIN', 'CLOUDFRONT_KEY_PAIR_ID', 'CLOUDFRONT_PRIVATE_KEY'] as const;
    const values = names.map((name) => optional(name));
    if (values.every((value) => value === null)) {
      // AWS の各環境は CloudFront で配信する（バケットは CloudFront からだけ読める、#24）
      if (appEnv !== 'local' && appEnv !== 'test') problems.push(`${names.join('・')} がありません`);
      return null;
    }
    const missing = names.filter((_, index) => values[index] === null);
    if (missing.length > 0) {
      problems.push(`${missing.join('・')} がありません（CloudFront の設定はすべて指定してください）`);
      return null;
    }
    const [domain, keyPairId, privateKey] = values as [string, string, string];
    // Secrets Manager・環境変数では改行を \n で書くことがあるため、実際の改行に直す
    return { domain, keyPairId, privateKey: privateKey.replace(/\\n/g, '\n') };
  };
  const gemini = (): Config['gemini'] => {
    const apiKey = optional('GEMINI_API_KEY');
    if (!apiKey) {
      if (appEnv !== 'local' && appEnv !== 'test') problems.push('GEMINI_API_KEY がありません');
      return null;
    }
    // モデルの世代交代が速いため、モデル名はコードに書かず必ず指定してもらう
    return { apiKey, model: text('GEMINI_MODEL'), timeoutMs: positiveInt('GEMINI_TIMEOUT_MS', 60_000) };
  };
  const isAws = appEnv !== 'local' && appEnv !== 'test';
  const productSearch = (): Config['productSearch'] => {
    const rakuten = group('楽天市場', ['RAKUTEN_APPLICATION_ID', 'RAKUTEN_ACCESS_KEY', 'RAKUTEN_ORIGIN'], isAws);
    if (rakuten && !isOrigin(rakuten.RAKUTEN_ORIGIN)) {
      problems.push('RAKUTEN_ORIGIN はオリジン（例：https://cloop.com）にしてください');
    }
    const yahooClientId = optional('YAHOO_CLIENT_ID');
    if (!yahooClientId && isAws) problems.push('YAHOO_CLIENT_ID がありません');
    return {
      rakuten: rakuten
        ? {
            applicationId: rakuten.RAKUTEN_APPLICATION_ID,
            accessKey: rakuten.RAKUTEN_ACCESS_KEY,
            origin: rakuten.RAKUTEN_ORIGIN,
          }
        : null,
      yahoo: yahooClientId ? { clientId: yahooClientId } : null,
      timeoutMs: positiveInt('PRODUCT_SEARCH_TIMEOUT_MS', 6_000),
    };
  };
  /**
   * すべて指定するか、すべて省くかの組。
   * AWS の各環境は必須。
   */
  const group = <N extends string>(label: string, names: readonly N[], required: boolean): Record<N, string> | null => {
    const values = names.map((name) => optional(name));
    if (values.every((value) => value === null)) {
      if (required) problems.push(`${names.join('・')} がありません`);
      return null;
    }
    const missing = names.filter((_, index) => values[index] === null);
    if (missing.length > 0) {
      problems.push(`${missing.join('・')} がありません（${label}の設定はすべて指定してください）`);
      return null;
    }
    return Object.fromEntries(names.map((name, index) => [name, values[index] as string])) as Record<N, string>;
  };
  const authServer = (): Config['authServer'] => {
    const names = ['AUTH_SERVER_URL', 'AUTH_CLIENT_IDENTIFIER', 'AUTH_CLIENT_TOKEN'] as const;
    // ローカルは URL だけを pnpm local:auth が書き込むため、クライアントの値が揃うまでは「設定なし」として動かす
    if (!isAws && names.some((name) => optional(name) === null)) return null;
    const values = group('認可サーバー', names, isAws);
    if (!values) return null;
    try {
      new URL(values.AUTH_SERVER_URL);
    } catch {
      problems.push('AUTH_SERVER_URL は URL にしてください');
    }
    return {
      baseUrl: values.AUTH_SERVER_URL,
      clientIdentifier: values.AUTH_CLIENT_IDENTIFIER,
      accessToken: values.AUTH_CLIENT_TOKEN,
    };
  };
  const socialLogin = (): Config['socialLogin'] => {
    const googleWeb = group('Google', ['GOOGLE_WEB_CLIENT_ID', 'GOOGLE_WEB_CLIENT_SECRET'], isAws);
    const iosClientId = optional('GOOGLE_IOS_CLIENT_ID');
    const androidClientId = optional('GOOGLE_ANDROID_CLIENT_ID');
    if (!googleWeb && (iosClientId || androidClientId)) {
      // スマホの ID トークンの aud を確かめるときも、Web のクライアントの登録を前提にする
      problems.push(
        'GOOGLE_WEB_CLIENT_ID・GOOGLE_WEB_CLIENT_SECRET がありません（スマホのクライアント ID だけは指定できません）',
      );
    }
    const line = group('LINE', ['LINE_CHANNEL_ID', 'LINE_CHANNEL_SECRET'], isAws);
    const amazon = group('Amazon', ['AMAZON_CLIENT_ID', 'AMAZON_CLIENT_SECRET'], isAws);
    return {
      google: googleWeb
        ? {
            web: { clientId: googleWeb.GOOGLE_WEB_CLIENT_ID, clientSecret: googleWeb.GOOGLE_WEB_CLIENT_SECRET },
            iosClientId,
            androidClientId,
          }
        : null,
      line: line ? { channelId: line.LINE_CHANNEL_ID, channelSecret: line.LINE_CHANNEL_SECRET } : null,
      amazon: amazon ? { clientId: amazon.AMAZON_CLIENT_ID, clientSecret: amazon.AMAZON_CLIENT_SECRET } : null,
    };
  };
  // 出力するレベルは、ローカル・テストは debug、AWS の各環境は info を既定にする（#49）
  const logLevel = oneOf('LOG_LEVEL', LOG_LEVELS, appEnv === 'local' || appEnv === 'test' ? 'debug' : 'info');

  const webOrigins = (env.WEB_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');
  for (const origin of webOrigins) {
    // オリジンはスキーム・ホスト・ポートだけ（末尾の / やパスを含めない）、* は使わない（#29）
    if (!isOrigin(origin)) problems.push(`WEB_ORIGINS の ${origin} はオリジン（例：https://cloop.com）にしてください`);
  }

  const config: Config = {
    appEnv,
    logLevel,
    webOrigins,
    db: {
      host: text('DB_HOST'),
      port: port('DB_PORT', 3306),
      name: text('DB_NAME'),
      user: text('DB_USER'),
      password: text('DB_PASSWORD'),
      // AWS の各環境は TLS を既定にする（ローカル・テストは TLS なし）
      tls: flag('DB_TLS', appEnv !== 'local' && appEnv !== 'test'),
    },
    valkey: { host: text('VALKEY_HOST'), port: port('VALKEY_PORT', 6379), db: valkeyDb() },
    aws: {
      region: text('AWS_REGION', 'ap-northeast-1'),
      endpointUrl: optional('AWS_ENDPOINT_URL'),
      imagesBucket: text('S3_IMAGES_BUCKET'),
      jobsQueueUrl: text('SQS_JOBS_URL'),
      publicEndpointUrl: optional('AWS_PUBLIC_ENDPOINT_URL'),
    },
    cloudFront: cloudFront(),
    // 実行する権利の期限は、ワーカーの Lambda のタイムアウトより長く、キューの可視性タイムアウトより短くする
    jobs: {
      maxReceiveCount: positiveInt('SQS_MAX_RECEIVE_COUNT', 3),
      leaseSeconds: positiveInt('JOB_LEASE_SECONDS', 300),
    },
    authServer: authServer(),
    socialLogin: socialLogin(),
    gemini: gemini(),
    productSearch: productSearch(),
  };

  if (problems.length > 0) {
    throw new ConfigError(problems);
  }
  return config;
}
