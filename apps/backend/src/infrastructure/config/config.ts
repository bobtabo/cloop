/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { LogLevel } from '../../support/logging/logger';
import type { AuthServerOptions } from '../gateway/authorization/authorization-server-client';
import type { SocialLoginOptions } from '../gateway/common/social-login-verifier';

/** 動かす環境（Terraform の環境と揃える、test はテスト用）。 */
export const APP_ENVS = ['local', 'develop', 'staging', 'production', 'test'] as const;
export type AppEnv = (typeof APP_ENVS)[number];

/**
 * バックエンドの設定。
 * 読み込みは `loadConfig`。
 */
export type Config = {
  appEnv: AppEnv;
  logLevel: LogLevel;
  /** Web アプリのオリジン（CORS で受け付けるオリジン、#29）。 */
  webOrigins: readonly string[];
  /** tls は AWS（RDS）で TLS を使うか。 */
  db: { host: string; port: number; name: string; user: string; password: string; tls: boolean };
  /** db は Valkey の論理 DB の番号（結合テストは開発用と分ける）。 */
  valkey: { host: string; port: number; db: number };
  /**
   * endpointUrl はローカルの LocalStack。
   * publicEndpointUrl はクライアントに渡す署名付き URL の向き先
   * （ローカルの Lambda はコンテナの中から接続するため、ホストから見た URL を別に持つ、省略時は endpointUrl）。
   */
  aws: {
    region: string;
    endpointUrl: string | null;
    publicEndpointUrl: string | null;
    imagesBucket: string;
    jobsQueueUrl: string;
  };
  /**
   * 画像の配信（#24）。
   * AWS の各環境は CloudFront の署名付き URL、ローカル・テストは S3 の署名付き URL（null）。
   */
  cloudFront: { domain: string; keyPairId: string; privateKey: string } | null;
  /**
   * 非同期ジョブ（#13）。
   * maxReceiveCount はデッドレターキューに移すまでの受信回数（SQS の設定と合わせる）。
   * leaseSeconds は実行する権利の期限（ワーカーのタイムアウトより長く、可視性タイムアウトより短くする）。
   */
  jobs: { maxReceiveCount: number; leaseSeconds: number };
  /**
   * 認可サーバー（#26）。
   * AWS の各環境は必須。
   * ローカル・テストで無ければ null にし、認証が要る API はすべて 401 にする。
   * accessToken は cloop をクライアントとして登録したときのアクセストークン（秘密情報、#29）。
   */
  authServer: AuthServerOptions | null;
  /**
   * ソーシャルログインのプロバイダーの登録（#25・#152）。
   * 登録の無いプロバイダーは null（ログインは 400）。
   */
  socialLogin: SocialLoginOptions;
  /**
   * 管理サイト専用の Google のクライアント（#230）。
   * 利用者のログインのクライアントとは別に登録する。
   * AWS の各環境は必須。
   * ローカル・テストで無ければ null にし、管理サイトのログインは 400 にする。
   */
  adminGoogle: { clientId: string; clientSecret: string } | null;
  /**
   * 管理サイトのデバッグのメニューの API（ダミーのアカウントで利用申請する）を受け付けるか。
   * ローカル・テストだけで使え、AWS の各環境で true にすると起動で止める。
   */
  adminDebug: boolean;
  /**
   * Slack App（#230、運用の通知・管理サイトの利用承認）。
   * 無ければ null にし、通知を送らずログに出す（Slack からの操作は 401）。
   * botToken・signingSecret は秘密情報。
   */
  slack: { botToken: string; signingSecret: string; approvalChannelId: string } | null;
  /**
   * Gemini API（#35）。
   * AWS の各環境は必須。
   * ローカル・テストでキーが無ければ null にし、画像解析の偽物（スタブ）を使う。
   * timeoutMs は 1 回の呼び出しのタイムアウト。
   * 画像の処理の時間を足しても、ワーカーの Lambda のタイムアウトに収まるようにする。
   */
  gemini: { apiKey: string; model: string; timeoutMs: number } | null;
  /**
   * 商品検索（#35）。
   * AWS の各環境は必須。
   * ローカル・テストでキーが無いサービスは null にし、商品検索の偽物（スタブ）を使う。
   * timeoutMs は 1 回の呼び出しのタイムアウト。
   * 2 つのサービスの呼び出し（再試行を含む）が API Gateway の 29 秒に収まるようにする。
   */
  productSearch: {
    rakuten: { applicationId: string; accessKey: string; origin: string } | null;
    yahoo: { clientId: string } | null;
    timeoutMs: number;
  };
};

/** 環境変数の値（process.env と Secrets Manager の値を重ねたもの）。 */
export type EnvSource = Readonly<Record<string, string | undefined>>;
