import type { ConnectionOptions } from 'mysql2/promise';

/** DB の接続先。 */
export type DbConnectionConfig = {
  host: string;
  port: number;
  name: string;
  user: string;
  password: string;
  /** TLS で接続するか（AWS の RDS）。 */
  tls: boolean;
};

/**
 * mysql2 の接続の設定（アプリ・マイグレーション・シードで共通）。
 * - 日時は日本時間で扱う（接続のタイムゾーンを +09:00 にする。#20）
 * - AWS（RDS）は TLS で接続し、RDS の証明書で確かめる（#29「AWS 内の通信も暗号化する」）
 * - ローカル（TLS なし）は、MySQL 8.4 の既定の認証（caching_sha2_password）のために、サーバーの公開鍵の取得を許す
 */
export function connectionOptions(config: DbConnectionConfig): ConnectionOptions {
  return {
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.name,
    timezone: '+09:00',
    charset: 'utf8mb4',
    connectTimeout: 5000,
    ...(config.tls ? { ssl: 'Amazon RDS' } : { allowPublicKeyRetrieval: true }),
  };
}

/** 接続ごとに設定するセッションの値。 */
export const SESSION_TIME_ZONE_SQL = "SET time_zone = '+09:00'";

/**
 * 接続のセッションのタイムゾーンを日本時間にする（#20）。
 * mysql2 の timezone は JavaScript の Date との変換だけに効くため、DB 側の CURRENT_TIMESTAMP などのために、セッションにも設定する。
 */
export async function applySessionSettings(connection: { query: (sql: string) => Promise<unknown> }): Promise<void> {
  await connection.query(SESSION_TIME_ZONE_SQL);
}

/** 環境変数から接続先を読む（スクリプト用。アプリは Config から作る）。 */
export function connectionConfigFromEnv(env: NodeJS.ProcessEnv): DbConnectionConfig {
  return {
    host: env.DB_HOST ?? '127.0.0.1',
    port: Number(env.DB_PORT ?? 3306),
    name: env.DB_NAME ?? '',
    user: env.DB_USER ?? '',
    password: env.DB_PASSWORD ?? '',
    // アプリ（parseConfig）と同じく、AWS の各環境は TLS を既定にする（ローカル・テストは TLS なし）
    tls: env.DB_TLS ? env.DB_TLS.trim() === 'true' : !['local', 'test'].includes(env.APP_ENV ?? 'local'),
  };
}
