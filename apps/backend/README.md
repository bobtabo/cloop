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
> 現在は要件定義・設計段階のため、実装はまだありません。<br/>
> 記載のバージョンは採用予定のもので、実装時に確定します。

## :building_construction: アーキテクチャ

DDD + クリーンアーキテクチャを採用する予定です。<br/>
各レイヤーの詳細な責務は検討中です。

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

全体の構成は検討中です。データベース関連の配置は次のとおりです（[#22](https://github.com/bobtabo/cloop/issues/22)）。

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

## :package: 主要パッケージ

| パッケージ | 用途 |
|---|---|
| `hono` | HTTP フレームワーク |
| `@hono/aws-lambda` | AWS Lambda のアダプター（Hono 5 から別パッケージ） |
| `@hono/node-server` | ローカルで Lambda を介さずに動かすためのサーバー |
| `drizzle-orm` | ORM |
| `drizzle-kit` | マイグレーションの生成・適用 |
| `@dbml/core` | DBML の解析（Drizzle ORM のスキーマの生成） |
| `vitest` | テスト |

MySQL ドライバー、Valkey（Redis 互換）のクライアント、Gemini API の SDK などのその他のパッケージは検討中です。

## :rocket: セットアップ

### 1. 依存パッケージのインストール

Node.js はリポジトリのルートの `.nvmrc`（24 系）に合わせます。リポジトリのルートで実行します。

```bash
pnpm install
```

### 2. 環境変数の設定

検討中です（ローカル開発環境の Issue で決めます）。

### 3. 起動

リポジトリのルートで実行します。`http://localhost:8787/api/health` で動作を確かめられます。

```bash
pnpm backend
```

### 4. テスト・型チェック

```bash
pnpm --filter @cloop/backend test
pnpm --filter @cloop/backend typecheck
```

## :whale: Docker

検討中です。
