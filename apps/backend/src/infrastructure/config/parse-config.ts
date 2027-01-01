/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { APP_ENVS, type Config, type EnvSource } from './config';
import { ConfigError } from './config-error';
import { EnvReader } from './env-reader';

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

/** 設定を読む組（環境変数の読み手と、AWS の環境か） */
type Section = { reader: EnvReader; isAws: boolean };

/**
 * CloudFront の設定を読みます。
 * AWS の各環境は CloudFront で配信する（バケットは CloudFront からだけ読める、#24）ため必須です。
 *
 * @param section - 設定を読む組
 * @returns CloudFront の設定（省いたときは null）
 */
const cloudFront = ({ reader, isAws }: Section): Config['cloudFront'] => {
  const values = reader.group(
    'CloudFront ',
    ['CLOUDFRONT_DOMAIN', 'CLOUDFRONT_KEY_PAIR_ID', 'CLOUDFRONT_PRIVATE_KEY'] as const,
    isAws,
  );
  if (!values) return null;
  return {
    domain: values.CLOUDFRONT_DOMAIN,
    keyPairId: values.CLOUDFRONT_KEY_PAIR_ID,
    // Secrets Manager・環境変数では改行を \n で書くことがあるため、実際の改行に直す
    privateKey: values.CLOUDFRONT_PRIVATE_KEY.replace(/\\n/g, '\n'),
  };
};

/**
 * Gemini API の設定を読みます。
 * モデルの世代交代が速いため、モデル名はコードに書かず必ず指定してもらいます。
 *
 * @param section - 設定を読む組
 * @returns Gemini API の設定（省いたときは null）
 */
const gemini = ({ reader, isAws }: Section): Config['gemini'] => {
  const apiKey = reader.optional('GEMINI_API_KEY');
  if (!apiKey) {
    if (isAws) reader.report('GEMINI_API_KEY がありません');
    return null;
  }
  return { apiKey, model: reader.text('GEMINI_MODEL'), timeoutMs: reader.positiveInt('GEMINI_TIMEOUT_MS', 60_000) };
};

/**
 * 商品検索（楽天市場・Yahoo!ショッピング）の設定を読みます。
 *
 * @param section - 設定を読む組
 * @returns 商品検索の設定
 */
const productSearch = ({ reader, isAws }: Section): Config['productSearch'] => {
  const rakuten = reader.group('楽天市場', ['RAKUTEN_APPLICATION_ID', 'RAKUTEN_ACCESS_KEY', 'RAKUTEN_ORIGIN'], isAws);
  if (rakuten && !isOrigin(rakuten.RAKUTEN_ORIGIN)) {
    reader.report('RAKUTEN_ORIGIN はオリジン（例：https://cloop.com）にしてください');
  }
  const yahooClientId = reader.optional('YAHOO_CLIENT_ID');
  if (!yahooClientId && isAws) reader.report('YAHOO_CLIENT_ID がありません');
  return {
    rakuten: rakuten
      ? {
          applicationId: rakuten.RAKUTEN_APPLICATION_ID,
          accessKey: rakuten.RAKUTEN_ACCESS_KEY,
          origin: rakuten.RAKUTEN_ORIGIN,
        }
      : null,
    yahoo: yahooClientId ? { clientId: yahooClientId } : null,
    timeoutMs: reader.positiveInt('PRODUCT_SEARCH_TIMEOUT_MS', 6_000),
  };
};

/**
 * 認可サーバーの設定を読みます。
 * ローカルは URL だけを pnpm local:auth が書き込むため、クライアントの値が揃うまでは「設定なし」として動かします。
 *
 * @param section - 設定を読む組
 * @returns 認可サーバーの設定（省いたときは null）
 */
const authServer = ({ reader, isAws }: Section): Config['authServer'] => {
  const names = ['AUTH_SERVER_URL', 'AUTH_CLIENT_IDENTIFIER', 'AUTH_CLIENT_TOKEN'] as const;
  if (!isAws && names.some((name) => reader.optional(name) === null)) return null;
  const values = reader.group('認可サーバー', names, isAws);
  if (!values) return null;
  try {
    new URL(values.AUTH_SERVER_URL);
  } catch {
    reader.report('AUTH_SERVER_URL は URL にしてください');
  }
  return {
    baseUrl: values.AUTH_SERVER_URL,
    clientIdentifier: values.AUTH_CLIENT_IDENTIFIER,
    accessToken: values.AUTH_CLIENT_TOKEN,
  };
};

/**
 * ソーシャルログイン（Google・LINE・Amazon）の設定を読みます。
 *
 * @param section - 設定を読む組
 * @returns ソーシャルログインの設定
 */
const socialLogin = ({ reader, isAws }: Section): Config['socialLogin'] => {
  const googleWeb = reader.group('Google', ['GOOGLE_WEB_CLIENT_ID', 'GOOGLE_WEB_CLIENT_SECRET'], isAws);
  const iosClientId = reader.optional('GOOGLE_IOS_CLIENT_ID');
  const androidClientId = reader.optional('GOOGLE_ANDROID_CLIENT_ID');
  if (!googleWeb && (iosClientId || androidClientId)) {
    // スマホの ID トークンの aud を確かめるときも、Web のクライアントの登録を前提にする
    reader.report(
      'GOOGLE_WEB_CLIENT_ID・GOOGLE_WEB_CLIENT_SECRET がありません（スマホのクライアント ID だけは指定できません）',
    );
  }
  const line = reader.group('LINE', ['LINE_CHANNEL_ID', 'LINE_CHANNEL_SECRET'], isAws);
  const amazon = reader.group('Amazon', ['AMAZON_CLIENT_ID', 'AMAZON_CLIENT_SECRET'], isAws);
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

/**
 * 管理サイト専用の Google のクライアントの設定を読みます。
 *
 * @param section - 設定を読む組
 * @returns 管理サイトの Google のクライアントの設定（省いたときは null）
 */
const adminGoogle = ({ reader, isAws }: Section): Config['adminGoogle'] => {
  const values = reader.group('管理サイトの Google', ['GOOGLE_ADMIN_CLIENT_ID', 'GOOGLE_ADMIN_CLIENT_SECRET'], isAws);
  return values ? { clientId: values.GOOGLE_ADMIN_CLIENT_ID, clientSecret: values.GOOGLE_ADMIN_CLIENT_SECRET } : null;
};

/**
 * 管理サイトのデバッグのメニューを使うかを読みます。
 * AWS の各環境では使えません。
 *
 * @param section - 環境変数の読み取りと、AWS の環境か
 * @returns 使うか
 */
const adminDebug = ({ reader, isAws }: Section): boolean => {
  const enabled = reader.flag('ADMIN_DEBUG', false);
  if (enabled && isAws) reader.report('ADMIN_DEBUG は、ローカル・テストだけで true にできます');
  return enabled && !isAws;
};

/**
 * Slack App の設定を読みます（どの環境でも省けます）。
 *
 * @param section - 設定を読む組
 * @returns Slack App の設定（省いたときは null）
 */
const slack = ({ reader }: Section): Config['slack'] => {
  const values = reader.group(
    'Slack ',
    ['SLACK_BOT_TOKEN', 'SLACK_SIGNING_SECRET', 'SLACK_APPROVAL_CHANNEL_ID'] as const,
    false,
  );
  return values
    ? {
        botToken: values.SLACK_BOT_TOKEN,
        signingSecret: values.SLACK_SIGNING_SECRET,
        approvalChannelId: values.SLACK_APPROVAL_CHANNEL_ID,
      }
    : null;
};

/**
 * Web のオリジンの一覧（カンマ区切り）を読みます。
 * オリジンはスキーム・ホスト・ポートだけ（末尾の / やパスを含めない）で、* は使いません（#29）。
 *
 * @param env - 環境変数
 * @param reader - 環境変数の読み手
 * @returns オリジンの一覧
 */
const webOrigins = (env: EnvSource, reader: EnvReader): string[] => {
  const origins = (env.WEB_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');
  for (const origin of origins) {
    if (!isOrigin(origin)) reader.report(`WEB_ORIGINS の ${origin} はオリジン（例：https://cloop.com）にしてください`);
  }
  return origins;
};

/**
 * 環境変数から設定を作ります（#14・#29）。
 * ローカルは `.env`（tsx の --env-file・Terraform の Lambda の環境変数）、AWS は Secrets Manager の値を重ねて渡します（`loadConfig`）。
 *
 * @param env - 環境変数
 * @returns 設定
 * @throws ConfigError 足りない値・誤った値があるとき（まとめて知らせる）
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function parseConfig(env: EnvSource): Config {
  const reader = new EnvReader(env);
  const appEnv = reader.oneOf('APP_ENV', APP_ENVS, 'local');
  const isAws = appEnv !== 'local' && appEnv !== 'test';
  const section: Section = { reader, isAws };

  const config: Config = {
    appEnv,
    // 出力するレベルは、ローカル・テストは debug、AWS の各環境は info を既定にする（#49）
    logLevel: reader.oneOf('LOG_LEVEL', LOG_LEVELS, isAws ? 'info' : 'debug'),
    webOrigins: webOrigins(env, reader),
    db: {
      host: reader.text('DB_HOST'),
      port: reader.port('DB_PORT', 3306),
      name: reader.text('DB_NAME'),
      user: reader.text('DB_USER'),
      password: reader.text('DB_PASSWORD'),
      // AWS の各環境は TLS を既定にする（ローカル・テストは TLS なし）
      tls: reader.flag('DB_TLS', isAws),
    },
    valkey: {
      host: reader.text('VALKEY_HOST'),
      port: reader.port('VALKEY_PORT', 6379),
      db: reader.integer('VALKEY_DB', { min: 0, max: 15 }, 0, 'VALKEY_DB は 0〜15 の整数にしてください'),
    },
    aws: {
      region: reader.text('AWS_REGION', 'ap-northeast-1'),
      endpointUrl: reader.optional('AWS_ENDPOINT_URL'),
      imagesBucket: reader.text('S3_IMAGES_BUCKET'),
      jobsQueueUrl: reader.text('SQS_JOBS_URL'),
      publicEndpointUrl: reader.optional('AWS_PUBLIC_ENDPOINT_URL'),
    },
    cloudFront: cloudFront(section),
    // 実行する権利の期限は、ワーカーの Lambda のタイムアウトより長く、キューの可視性タイムアウトより短くする
    jobs: {
      maxReceiveCount: reader.positiveInt('SQS_MAX_RECEIVE_COUNT', 3),
      leaseSeconds: reader.positiveInt('JOB_LEASE_SECONDS', 300),
    },
    authServer: authServer(section),
    socialLogin: socialLogin(section),
    adminGoogle: adminGoogle(section),
    adminDebug: adminDebug(section),
    slack: slack(section),
    gemini: gemini(section),
    productSearch: productSearch(section),
  };

  if (reader.problems.length > 0) {
    throw new ConfigError(reader.problems);
  }
  return config;
}
