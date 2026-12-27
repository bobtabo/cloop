/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { LogLevel } from '../../support/logging/logger';
import type { AuthServerOptions } from '../gateway/authorization/authorization-server-client';
import type { SocialLoginOptions } from '../gateway/common/social-login-verifier';

/** 動かす環境（Terraform の環境と揃える。test はテスト用）。 */
export const APP_ENVS = ['local', 'develop', 'staging', 'production', 'test'] as const;
export type AppEnv = (typeof APP_ENVS)[number];

const LOG_LEVELS = ['debug', 'info', 'warn', 'error'] as const;

/** バックエンドの設定。読み込みは loadConfig。 */
export type Config = {
  appEnv: AppEnv;
  logLevel: LogLevel;
  /** Web アプリのオリジン（CORS で受け付けるオリジン。#29）。 */
  webOrigins: readonly string[];
  /** tls は AWS（RDS）で TLS を使うか。 */
  db: { host: string; port: number; name: string; user: string; password: string; tls: boolean };
  /** db は Valkey の論理 DB の番号（結合テストは開発用と分ける）。 */
  valkey: { host: string; port: number; db: number };
  /**
   * endpointUrl はローカルの LocalStack。publicEndpointUrl はクライアントに渡す署名付き URL の向き先
   * （ローカルの Lambda はコンテナの中から接続するため、ホストから見た URL を別に持つ。省略時は endpointUrl）。
   */
  aws: {
    region: string;
    endpointUrl: string | null;
    publicEndpointUrl: string | null;
    imagesBucket: string;
    jobsQueueUrl: string;
  };
  /** 画像の配信（#24）。AWS の各環境は CloudFront の署名付き URL、ローカル・テストは S3 の署名付き URL（null）。 */
  cloudFront: { domain: string; keyPairId: string; privateKey: string } | null;
  /**
   * 非同期ジョブ（#13）。maxReceiveCount はデッドレターキューに移すまでの受信回数（SQS の設定と合わせる）。
   * leaseSeconds は実行する権利の期限（ワーカーのタイムアウトより長く、可視性タイムアウトより短くする）。
   */
  jobs: { maxReceiveCount: number; leaseSeconds: number };
  /**
   * 認可サーバー（#26）。AWS の各環境は必須。ローカル・テストで無ければ null にし、認証が要る API はすべて 401 にする。
   * accessToken は cloop をクライアントとして登録したときのアクセストークン（秘密情報。#29）。
   */
  authServer: AuthServerOptions | null;
  /** ソーシャルログインのプロバイダーの登録（#25・#152）。登録の無いプロバイダーは null（ログインは 400）。 */
  socialLogin: SocialLoginOptions;
  /**
   * Gemini API（#35）。AWS の各環境は必須。ローカル・テストでキーが無ければ null にし、画像解析の偽物（スタブ）を使う。
   * timeoutMs は 1 回の呼び出しのタイムアウト。画像の処理の時間を足しても、ワーカーの Lambda のタイムアウトに収まるようにする。
   */
  gemini: { apiKey: string; model: string; timeoutMs: number } | null;
  /**
   * 商品検索（#35）。AWS の各環境は必須。ローカル・テストでキーが無いサービスは null にし、商品検索の偽物（スタブ）を使う。
   * timeoutMs は 1 回の呼び出しのタイムアウト。2 つのサービスの呼び出し（再試行を含む）が API Gateway の 29 秒に収まるようにする。
   */
  productSearch: {
    rakuten: { applicationId: string; accessKey: string; origin: string } | null;
    yahoo: { clientId: string } | null;
    timeoutMs: number;
  };
};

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

/** 環境変数の値（process.env と Secrets Manager の値を重ねたもの）。 */
export type EnvSource = Readonly<Record<string, string | undefined>>;

/**
 * 設定の誤りのエラークラスです。起動時に投げ、足りない名前をまとめて知らせます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ConfigError extends Error {
  /**
   * コンストラクタです。
   *
   * @param problems - 誤りの一覧
   */
  constructor(readonly problems: readonly string[]) {
    super(`設定に誤りがあります: ${problems.join(', ')}`);
    this.name = 'ConfigError';
  }
}

/**
 * 環境変数から設定を作ります（#14・#29）。
 *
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
      // AWS の各環境は CloudFront で配信する（バケットは CloudFront からだけ読める。#24）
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
  /** すべて指定するか、すべて省くかの組。AWS の各環境は必須。 */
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
    // オリジンはスキーム・ホスト・ポートだけ（末尾の / やパスを含めない）。* は使わない（#29）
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

/** Secrets Manager の秘密情報を読む関数（テストで差し替える）。値は「環境変数の名前 → 値」の JSON。 */
export type SecretReader = (secretId: string, region: string | undefined) => Promise<Record<string, string>>;

/**
 * Secrets Manager から秘密情報を読みます（AWS だけ。SDK は必要なときだけ読み込みます）。
 *
 * @param secretId - 秘密情報の ID
 * @param region - AWS のリージョン
 * @returns 環境変数の名前と値の組
 */
export const readSecretsManager: SecretReader = async (secretId, region) => {
  const { SecretsManagerClient, GetSecretValueCommand } = await import('@aws-sdk/client-secrets-manager');
  const client = new SecretsManagerClient(region ? { region } : {});
  const result = await client.send(new GetSecretValueCommand({ SecretId: secretId }));
  if (!result.SecretString) {
    throw new ConfigError([`秘密情報 ${secretId} に文字列の値がありません`]);
  }
  const parsed: unknown = JSON.parse(result.SecretString);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new ConfigError([`秘密情報 ${secretId} は「環境変数の名前 → 値」の JSON にしてください`]);
  }
  return Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, String(value)]));
};

/**
 * 設定を読み込みます。
 *
 * - `SECRETS_ID` があれば（AWS）、Secrets Manager の秘密情報（「環境変数の名前 → 値」の JSON）を環境変数に重ねます（#14・#29）
 * - ローカルは `.env` の値だけを使います（`SECRETS_ID` は置きません）
 *
 * @param env - 環境変数
 * @param readSecret - 秘密情報を読む関数
 * @returns 設定
 * @throws ConfigError 足りない値・誤った値があるとき
 */
export async function loadConfig(
  env: EnvSource = process.env,
  readSecret: SecretReader = readSecretsManager,
): Promise<Config> {
  const secretId = env.SECRETS_ID?.trim();
  if (!secretId) {
    return parseConfig(env);
  }
  const secrets = await readSecret(secretId, env.AWS_REGION);
  return parseConfig({ ...env, ...secrets });
}
