// このファイルは schema.dbml から生成しています。直接編集しないでください。
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  char,
  date,
  decimal,
  foreignKey,
  index,
  int,
  mysqlTable,
  primaryKey,
  text,
  tinyint,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';

import { jstDatetime } from './types';

/** ユーザー（アカウント）。メールアドレスはプロバイダーごとに user_providers に持つ */
export const users = mysqlTable('users', {
  /** ユーザーID */
  id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
  /** 登録日時 */
  createdAt: jstDatetime('created_at')
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`),
  /** 更新日時 */
  updatedAt: jstDatetime('updated_at')
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`),
});

/** 認証プロバイダーの連携。1 ユーザーに複数のプロバイダーを紐付ける */
export const userProviders = mysqlTable(
  'user_providers',
  {
    /** 連携ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** ユーザーID */
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    /** プロバイダー。区分値（値は共通パッケージの区分値の定義で定める） */
    provider: varchar('provider', { length: 20 }).notNull(),
    /** プロバイダーのユーザー識別子（OpenID Connect の sub 等） */
    providerUserId: varchar('provider_user_id', { length: 255 }).notNull(),
    /** プロバイダーから取得したメールアドレス */
    email: varchar('email', { length: 255 }),
    /** プロバイダーから取得したアバター画像の URL（Amazon は取得できない） */
    avatarUrl: varchar('avatar_url', { length: 2048 }),
    /** 最終ログイン日時（マイページの「ログイン中のプロバイダー」の判定には使わない） */
    lastLoginAt: jstDatetime('last_login_at'),
    /** 連携日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    uniqueIndex('uq_user_providers_provider_user').on(t.provider, t.providerUserId),
    uniqueIndex('uq_user_providers_user_provider').on(t.userId, t.provider),
    foreignKey({ name: 'fk_user_providers_user', columns: [t.userId], foreignColumns: [users.id] }).onDelete('cascade'),
  ],
);

/** 利用設定（コーディネート提案に使う）。ユーザーと 1 対 1 */
export const userSettings = mysqlTable(
  'user_settings',
  {
    /** ユーザーID */
    userId: bigint('user_id', { mode: 'number' }).notNull().primaryKey(),
    /** 活動地域。未設定を許容する（初回登録直後）。区分値（値は共通パッケージの区分値の定義で定める） */
    region: varchar('region', { length: 20 }),
    /** 体感の傾向。区分値（値は共通パッケージの区分値の定義で定める） */
    temperatureTendency: varchar('temperature_tendency', { length: 20 }).notNull(),
    /** ライフスタイル。区分値（値は共通パッケージの区分値の定義で定める） */
    lifestyle: varchar('lifestyle', { length: 20 }),
    /** 楽観排他ロックのバージョン（更新のたびに 1 増やす） */
    version: int('version').notNull().default(0),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    foreignKey({ name: 'fk_user_settings_user', columns: [t.userId], foreignColumns: [users.id] }).onDelete('cascade'),
  ],
);

/** リフレッシュトークン（#28）。値はハッシュだけを持つ。使うたびに新しいものに置き換え、使用済みのものが再び使われたら同じ系列をすべて無効にする */
export const refreshTokens = mysqlTable(
  'refresh_tokens',
  {
    /** リフレッシュトークンID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** ユーザーID */
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    /** 系列の ID（ログインごとに作り、置き換えても引き継ぐ。UUID） */
    familyId: varchar('family_id', { length: 36 }).notNull(),
    /** リフレッシュトークンのハッシュ（SHA-256 の 16 進数） */
    tokenHash: char('token_hash', { length: 64 }).notNull(),
    /** ログインに使ったプロバイダー（マイページの「ログイン中のプロバイダー」の判定に使う）。区分値（値は共通パッケージの区分値の定義で定める） */
    provider: varchar('provider', { length: 20 }).notNull(),
    /** 有効期限 */
    expiresAt: jstDatetime('expires_at').notNull(),
    /** 使用日時（置き換えたとき。NULL なら未使用） */
    usedAt: jstDatetime('used_at'),
    /** 無効にした日時（ログアウト・再使用の検知） */
    revokedAt: jstDatetime('revoked_at'),
    /** 発行日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    uniqueIndex('uq_refresh_tokens_token_hash').on(t.tokenHash),
    index('idx_refresh_tokens_user_family').on(t.userId, t.familyId),
    foreignKey({ name: 'fk_refresh_tokens_user', columns: [t.userId], foreignColumns: [users.id] }).onDelete('cascade'),
  ],
);

/** アイテム（クローゼットの服）。削除は論理削除で、着用履歴からは削除後も参照する */
export const items = mysqlTable(
  'items',
  {
    /** アイテムID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** ユーザーID */
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    /** アイテム名 */
    name: varchar('name', { length: 100 }).notNull(),
    /** お気に入り（#1） */
    isFavorite: boolean('is_favorite').notNull().default(false),
    /** カテゴリー。区分値（値は共通パッケージの区分値の定義で定める） */
    category: varchar('category', { length: 20 }).notNull(),
    /** カラー。区分値（値は共通パッケージの区分値の定義で定める） */
    color: varchar('color', { length: 20 }),
    /** 柄（#1 の候補。画面は未実装） */
    pattern: varchar('pattern', { length: 50 }),
    /** 素材 */
    material: varchar('material', { length: 100 }),
    /** 生地の厚さ（#1 の候補。画面は未実装）。区分値（値は共通パッケージの区分値の定義で定める） */
    thickness: varchar('thickness', { length: 20 }),
    /** サイズ（#1 の候補。画面は未実装） */
    size: varchar('size', { length: 20 }),
    /** ブランド */
    brand: varchar('brand', { length: 100 }),
    /** 購入価格（円）。ユーザーが入力する。外部サービスの販売価格とは別 */
    purchasePrice: int('purchase_price'),
    /** 購入日。ユーザーが入力する */
    purchaseDate: date('purchase_date', { mode: 'string' }),
    /** 購入ショップ（#1 の候補。画面は未実装） */
    purchaseShop: varchar('purchase_shop', { length: 100 }),
    /** メモ（#1 の候補。画面は未実装） */
    memo: text('memo'),
    /** 削除日時（論理削除） */
    deletedAt: jstDatetime('deleted_at'),
    /** 楽観排他ロックのバージョン（更新のたびに 1 増やす） */
    version: int('version').notNull().default(0),
    /** 登録日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    index('idx_items_user_category').on(t.userId, t.deletedAt, t.category),
    uniqueIndex('uq_items_id_user').on(t.id, t.userId),
    foreignKey({ name: 'fk_items_user', columns: [t.userId], foreignColumns: [users.id] }).onDelete('cascade'),
  ],
);

/** アイテムの画像。一覧・詳細で表示する。1 アイテムに複数枚 */
export const itemImages = mysqlTable(
  'item_images',
  {
    /** 画像ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** アイテムID */
    itemId: bigint('item_id', { mode: 'number' }).notNull(),
    /** 画像の保存先のキー（S3 のオブジェクトキー） */
    storageKey: varchar('storage_key', { length: 255 }).notNull(),
    /** 表示順（0 が一覧に表示する代表画像） */
    sortOrder: tinyint('sort_order').notNull().default(0),
    /** 登録日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    uniqueIndex('uq_item_images_item_order').on(t.itemId, t.sortOrder),
    foreignKey({ name: 'fk_item_images_item', columns: [t.itemId], foreignColumns: [items.id] }).onDelete('cascade'),
  ],
);

/** 外部サービスから取得した商品情報。アイテムと 1 対 1（取得し直すと上書き） */
export const itemProducts = mysqlTable(
  'item_products',
  {
    /** アイテムID */
    itemId: bigint('item_id', { mode: 'number' }).notNull().primaryKey(),
    /** 外部サービス。区分値（値は共通パッケージの区分値の定義で定める） */
    service: varchar('service', { length: 20 }).notNull(),
    /** 外部サービスの商品識別子（楽天: itemCode、Yahoo!: code 等） */
    externalId: varchar('external_id', { length: 255 }).notNull(),
    /** 商品名 */
    productName: varchar('product_name', { length: 255 }).notNull(),
    /** 販売価格（円）。取得時点の価格で、購入価格とは限らない */
    price: int('price'),
    /** ショップ名 */
    shopName: varchar('shop_name', { length: 100 }),
    /** 商品ページの URL */
    url: varchar('url', { length: 2048 }).notNull(),
    /** 取得日時 */
    fetchedAt: jstDatetime('fetched_at').notNull(),
  },
  (t) => [
    foreignKey({ name: 'fk_item_products_item', columns: [t.itemId], foreignColumns: [items.id] }).onDelete('cascade'),
  ],
);

/** 着用履歴。評価は後から登録できるため任意 */
export const wearRecords = mysqlTable(
  'wear_records',
  {
    /** 着用履歴ID */
    id: bigint('id', { mode: 'number' }).notNull().autoincrement().primaryKey(),
    /** ユーザーID */
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    /** 着用日 */
    wornOn: date('worn_on', { mode: 'string' }).notNull(),
    /** 活動地域（着用時の気象情報に対応する地域）。区分値（値は共通パッケージの区分値の定義で定める） */
    region: varchar('region', { length: 20 }).notNull(),
    /** 着用シーン。区分値（値は共通パッケージの区分値の定義で定める） */
    scene: varchar('scene', { length: 20 }),
    /** 天候（実際の観測。未取得なら NULL）。区分値（値は共通パッケージの区分値の定義で定める） */
    weatherCondition: varchar('weather_condition', { length: 20 }),
    /** 最高気温（℃。観測値） */
    highCelsius: decimal('high_celsius', { precision: 4, scale: 1 }),
    /** 最低気温（℃。観測値） */
    lowCelsius: decimal('low_celsius', { precision: 4, scale: 1 }),
    /** 降水量（mm。観測値） */
    precipitationMm: decimal('precipitation_mm', { precision: 5, scale: 1 }),
    /** 湿度（%。観測値） */
    humidityPercent: tinyint('humidity_percent'),
    /** 風速（m/s。観測値） */
    windSpeedMps: decimal('wind_speed_mps', { precision: 4, scale: 1 }),
    /** 気象情報の取得日時 */
    weatherObservedAt: jstDatetime('weather_observed_at'),
    /** 暑さ／寒さに対する評価（体感評価）。区分値（値は共通パッケージの区分値の定義で定める） */
    feeling: varchar('feeling', { length: 20 }),
    /** 服装に対する満足度（1〜5。星 5 段階） */
    satisfaction: tinyint('satisfaction'),
    /** メモ */
    memo: text('memo'),
    /** 楽観排他ロックのバージョン（更新のたびに 1 増やす） */
    version: int('version').notNull().default(0),
    /** 登録日時 */
    createdAt: jstDatetime('created_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    /** 更新日時 */
    updatedAt: jstDatetime('updated_at')
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
  },
  (t) => [
    index('idx_wear_records_user_worn_on').on(t.userId, t.wornOn),
    uniqueIndex('uq_wear_records_id_user').on(t.id, t.userId),
    foreignKey({ name: 'fk_wear_records_user', columns: [t.userId], foreignColumns: [users.id] }).onDelete('cascade'),
  ],
);

/** 着用したアイテム。記録した時点のアイテム名・カテゴリー・代表画像を保持する。着用履歴とアイテムは同じユーザーのものに限る（複合外部キー） */
export const wearRecordItems = mysqlTable(
  'wear_record_items',
  {
    /** 着用履歴ID */
    wearRecordId: bigint('wear_record_id', { mode: 'number' }).notNull(),
    /** アイテムID（論理削除済みのアイテムも参照する） */
    itemId: bigint('item_id', { mode: 'number' }).notNull(),
    /** ユーザーID（着用履歴とアイテムの所有者を一致させるための複合外部キーに使う） */
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    /** 記録時点のアイテム名 */
    itemName: varchar('item_name', { length: 100 }).notNull(),
    /** 記録時点のカテゴリー。区分値（値は共通パッケージの区分値の定義で定める） */
    itemCategory: varchar('item_category', { length: 20 }).notNull(),
    /** 記録時点の代表画像の保存先のキー（S3 のオブジェクトキー）。アイテムの写真を差し替えても、着用履歴から参照される画像は削除しない */
    itemImageKey: varchar('item_image_key', { length: 255 }),
  },
  (t) => [
    primaryKey({ columns: [t.wearRecordId, t.itemId] }),
    index('idx_wear_record_items_item').on(t.itemId),
    foreignKey({
      name: 'fk_wear_record_items_record',
      columns: [t.wearRecordId, t.userId],
      foreignColumns: [wearRecords.id, wearRecords.userId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'fk_wear_record_items_item',
      columns: [t.itemId, t.userId],
      foreignColumns: [items.id, items.userId],
    }).onDelete('cascade'),
  ],
);
