<p align="center">
<a href="https://hono.dev/" target="_blank"><img src="https://cdn.simpleicons.org/hono" height="72" alt="Hono"></a>
&nbsp;&nbsp;
<a href="https://www.typescriptlang.org/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg" height="72" alt="TypeScript"></a>
&nbsp;&nbsp;
<a href="https://orm.drizzle.team/" target="_blank"><img src="https://cdn.simpleicons.org/drizzle" height="72" alt="Drizzle ORM"></a>
&nbsp;&nbsp;
<a href="https://ai.google.dev/" target="_blank"><img src="https://cdn.simpleicons.org/googlegemini" height="72" alt="Google Gemini"></a>
&nbsp;&nbsp;
<a href="https://vitest.dev/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vitest/vitest-original.svg" height="72" alt="Vitest"></a>
</p>

<p align="center">
<a href="https://hono.dev/"><img src="https://img.shields.io/badge/Hono-5.0-E36002?logo=hono&logoColor=white" alt="Hono 5.0"></a>
<a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript 6.0"></a>
<a href="https://orm.drizzle.team/"><img src="https://img.shields.io/badge/Drizzle_ORM-0.45-C5F74F?logo=drizzle&logoColor=black" alt="Drizzle ORM 0.45"></a>
<a href="https://ai.google.dev/"><img src="https://img.shields.io/badge/Gemini_API-Flash-8E75B2?logo=googlegemini&logoColor=white" alt="Gemini API Flash"></a>
<a href="https://vitest.dev/"><img src="https://img.shields.io/badge/Vitest-5.1-6E9F18?logo=vitest&logoColor=white" alt="Vitest 5.1"></a>
</p>

## :book: 概要

cloop の **バックエンド API** 実装です。

アイテムの登録・AI 画像解析、AI によるコーディネート提案、着用履歴の管理、ユーザー管理などを担います。<br/>
AWS Lambda（`@hono/aws-lambda`）とローカル環境の両方で動作させ、AI 処理には Google Gemini API を利用します。<br/>
API 仕様の参照先は検討中です。

> [!NOTE]
> 現在は共通の仕組み（設定・ログ・エラー・検証・回数制限・冪等キー・CORS・セキュリティヘッダー・ヘルスチェック）だけで、業務機能はまだ実装していません。<br/>
> 記載のバージョンのうち、Drizzle ORM・Gemini API は採用予定のもので、実装時に確定します。

## :building_construction: アーキテクチャ

DDD + クリーンアーキテクチャを採用します（[#15](https://github.com/bobtabo/cloop/issues/15)）。<br/>
依存の向きは Presentation → Application → Domain、Infrastructure → Domain（Application のポートの実装）です。

```text
HTTP Request
    │
    ▼
Route
    │  リクエスト解析・レスポンス整形
    ▼
UseCase
    │  アプリケーションロジック
    ▼
Domain
    │  エンティティ・リポジトリインターフェース・値オブジェクト
    ▼
Infrastructure
    │  Drizzle ORM 実装リポジトリ・Valkey キャッシュ・外部 API 連携
    ▼
MySQL / Valkey / Gemini API / 外部 API
```

### ドメイン一覧

要件定義で整理した業務をもとにした候補です。ドメイン境界は検討中です。

| ドメイン | 責務 |
|---|---|
| **クローゼット管理** | アイテムの登録・編集・論理削除・検索、AI 画像解析 |
| **コーディネート提案** | AI によるコーディネート提案・再提案 |
| **着用履歴管理** | 着用履歴・気象情報・着用時の評価の管理 |
| **ユーザー管理** | ソーシャルログイン、認証プロバイダー連携、利用設定、退会 |
| **ファッション情報連携** | 外部の商品情報の検索・紐付け・参照 |

## :file_folder: ディレクトリ構成

レイヤー → 業務（ドメイン）単位 → 技術要素の順で分けます（[#15](https://github.com/bobtabo/cloop/issues/15)）。業務ごとのディレクトリは、各機能の実装で足します。

```text
apps/backend/src/
├── app.ts                      # アプリの組み立て（共通のミドルウェア・ルート・エラーハンドラー）
├── bootstrap.ts                # 設定の読み込みと部品の組み立て（Lambda・Node.js の共通の入口）
├── lambda.ts                   # API Gateway → Lambda の入口
├── server.ts                   # ローカルで Lambda を介さずに動かす入口
├── presentation/
│   ├── http/env.ts             # ハンドラーの共通の型（リクエスト ID・ユーザー ID・検証済みの値）
│   ├── middleware/             # 共通のミドルウェア（下記）
│   └── route/                  # ルート（health.ts など）
├── application/
│   └── port/                   # Infrastructure が実装するインタフェース（ロガー・回数制限・冪等キー）
├── domain/
│   └── error/                  # エラーの種類（HTTP を知らない。#33）
└── infrastructure/
    ├── config/                 # 設定の読み込み（.env・Secrets Manager）
    ├── logging/                # 構造化ログ（JSON 1 行）
    ├── external/               # 外部 API の呼び出し（タイムアウト・再試行・ログ）
    └── cache/                  # 回数制限・冪等キーの保持先（Valkey の実装は #129）
```

データベース関連の配置は次のとおりです（[#22](https://github.com/bobtabo/cloop/issues/22)）。

```text
apps/backend/
├── drizzle.config.ts            # Drizzle Kit の設定
├── drizzle/                     # マイグレーション SQL（Drizzle Kit が生成。全環境の初期データを含む）
├── seeds/                       # 開発・検証用データの SQL（手動で投入）
├── scripts/
│   ├── dbml-to-drizzle.mjs      # DBML → Drizzle ORM のスキーマの変換スクリプト
│   └── fixtures/sample.dbml     # 変換スクリプトの動作確認用サンプル
└── src/infrastructure/model/
    └── schema.ts                # Drizzle ORM のスキーマ（生成物。手で修正しない）
```

データベース設計の正本は [`docs/database/`](../../docs/database/README.md) の DBML です。スキーマとマイグレーションは DBML から生成します。

## :gear: 共通の仕組み

### ミドルウェア

すべてのリクエストに付けるもの（`app.ts`）と、ルートごとに付けるものがあります。

| ミドルウェア | 付け方 | 内容 |
|---|---|---|
| `requestContext` | すべて | リクエスト ID（API Gateway のリクエスト ID）を用意し、`X-Request-Id` ヘッダーで返す。ログに自動で付ける（[#49](https://github.com/bobtabo/cloop/issues/49)） |
| `accessLog` | すべて | 1 リクエスト 1 件のアクセスログ（メソッド・ルート・ステータス・処理時間） |
| `securityHeaders` | すべて | `nosniff`・`X-Frame-Options`・CSP・HSTS・`Cache-Control: no-store`（[#29](https://github.com/bobtabo/cloop/issues/29)） |
| `corsPolicy` | すべて | `WEB_ORIGINS` のオリジンだけを受け付ける。クッキーの送信はログイン・リフレッシュ・ログアウトだけ（[#29](https://github.com/bobtabo/cloop/issues/29)） |
| `validate(operationId)` | ルートごと | OpenAPI のルール（`@cloop/api`）で形式を確かめ、整えた値を `c.get('input')` に置く（[#33](https://github.com/bobtabo/cloop/issues/33)） |
| `rateLimit(store, rule)` | 費用のかかる API | ユーザーごとの回数の制限。超えたら `429`。Valkey が使えなければ制限しない（[#29](https://github.com/bobtabo/cloop/issues/29)） |
| `idempotency(store)` | アイテム・着用履歴の登録 | 同じ冪等キーには最初の結果を返す。処理中は `409`（`duplicated_request`）（[#33](https://github.com/bobtabo/cloop/issues/33)） |

ルートの書き方の例です。認証のミドルウェア（`setUserId` でユーザー ID を設定する）は [#130](https://github.com/bobtabo/cloop/issues/130) で作ります。

```ts
app.post(
  '/wear-records/store',
  authenticate, // #130
  validate('createWearRecord'),
  idempotency(deps.idempotencyStore),
  async (c) => {
    const { body } = c.get('input');
    // usecase を呼ぶ
  },
);
```

### エラー

Domain・Application は、`domain/error` のエラーを投げます。HTTP のステータスとレスポンス（`{ "message": "<エラーの値>" }`）への変換は、共通のエラーハンドラーだけで行います（[#33](https://github.com/bobtabo/cloop/issues/33)）。

| エラー | HTTP | ログのレベル |
|---|---|---|
| `ValidationError`（`errors` 付き）・`BadRequestError`・`BusinessRuleError` | 400 | info |
| `UnauthenticatedError` | 401 | warn |
| `ForbiddenError` | 403 | warn |
| `NotFoundError` | 404 | info |
| `ConflictError` | 409 | info |
| `RateLimitError`・`ExternalServiceError`（外部のレート制限） | 429 | warn |
| `ExternalServiceError` | 503 | warn |
| そのほか（想定外のエラー） | 500（内部の情報は返さない） | error（スタックトレース付き） |

### ログ

JSON 1 行で標準出力に出します（[#49](https://github.com/bobtabo/cloop/issues/49)）。共通の項目は、日時・レベル・メッセージ・環境・リクエスト ID・ユーザー ID（ログイン中）・ジョブ ID（ジョブの中）です。<br/>
出力するレベルは `LOG_LEVEL` で切り替えます（既定はローカル・テストが `debug`、AWS の各環境が `info`）。<br/>
外部 API は `createExternalFetch` で呼び、呼び出し先・ステータス・処理時間・再試行の回数を出します。API キーなどの秘密情報のクエリパラメーターは伏せます。

### 設定

環境変数から読みます（`infrastructure/config`）。足りない値・誤った値は、起動時にまとめて知らせます。<br/>
AWS では `SECRETS_ID` を指定すると、Secrets Manager の秘密情報（「環境変数の名前 → 値」の JSON）を環境変数に重ねます。ローカルは `.env` だけを使います。

## :package: 主要パッケージ

| パッケージ | 用途 |
|---|---|
| `hono` | HTTP フレームワーク |
| `@hono/aws-lambda` | AWS Lambda のアダプター（Hono 5 から別パッケージ） |
| `@hono/node-server` | ローカルで Lambda を介さずに動かすためのサーバー |
| `@cloop/api` | API の型・入力の検証（OpenAPI から生成） |
| `@aws-sdk/client-secrets-manager` | 秘密情報の読み込み（AWS だけ。Lambda の実行環境の SDK を使うため、ビルドにはまとめない） |
| `esbuild` | Lambda 用のビルド |
| `drizzle-orm` | ORM |
| `drizzle-kit` | マイグレーションの生成・適用 |
| `@dbml/core` | DBML の解析（Drizzle ORM のスキーマの生成） |
| `vitest` | テスト |

MySQL ドライバー、Valkey（Redis 互換）のクライアントは [#129](https://github.com/bobtabo/cloop/issues/129)、Gemini API の SDK は [#133](https://github.com/bobtabo/cloop/issues/133) で追加します。

## :rocket: セットアップ

### 1. 依存パッケージのインストール

Node.js はリポジトリのルートの `.nvmrc`（24 系）に合わせます。リポジトリのルートで実行します。

```bash
pnpm install
```

### 2. 環境変数の設定

`.env.example` を `.env` にコピーします（`pnpm local env` でも作られます）。`.env` はコミットしません。<br/>
`.env` の値は、ホストで動かすとき（`pnpm backend`）に使います。テストはまだ `.env` を読みません（必要になったら #52 の方針で設定します）。LocalStack の Lambda には、Terraform がコンテナから見た値に置き換えて渡します。

```bash
cp apps/backend/.env.example apps/backend/.env
```

認可サーバーの URL（`AUTH_SERVER_URL`）は、`pnpm local:auth` で書き込みます（[`infra/docker/`](../../infra/docker/README.md) を参照）。

### 3. 起動

ホストで直接動かす方法と、LocalStack の API Gateway・Lambda で動かす方法があります。

#### ホストで直接動かす

リポジトリのルートで実行します。`.env` を読み込み、`http://localhost:8787/api/health` で動作を確かめられます。

```bash
pnpm backend
```

#### LocalStack の Lambda で動かす

[`infra/docker/`](../../infra/docker/README.md) の手順でローカル開発環境を起動すると、Lambda にデプロイされます。<br/>
ソースの変更をそのまま Lambda に反映する（ホットリロード）には、ビルドを監視します。

```bash
pnpm --filter @cloop/backend dev:lambda
```

| スクリプト | 内容 |
|---|---|
| `build:lambda` | Lambda 用に `dist/lambda/index.mjs` へまとめる（esbuild） |
| `dev:lambda` | `build:lambda` をソースの変更ごとに繰り返す |

### 4. テスト・型チェック

```bash
pnpm --filter @cloop/backend test
pnpm --filter @cloop/backend typecheck
```

## :whale: Docker

バックエンドはコンテナでは動かさず、LocalStack の Lambda として動かします。MySQL・Valkey・LocalStack の起動は [`infra/docker/`](../../infra/docker/README.md) を参照してください。
