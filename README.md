# <img src="icon.webp" height="30" style="margin-top:-4px;vertical-align:middle;" alt="cloop（クロープ）" /> cloop（クロープ）

<p align="center">
  <strong>smart digital closet</strong><br>
  <sub>Closet × Loop — 季節とともに巡る、デジタルクローゼット。</sub>
</p>

<p align="center">
  <a href="https://github.com/bobtabo/cloop/blob/main/LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue?style=flat-square"></a>
  <img alt="Status: Planning" src="https://img.shields.io/badge/status-planning-blue?style=flat-square">
</p>

**cloop** は、手持ちの服をデジタルで管理し、季節や天候、着用履歴などを考慮したコーディネート提案を目指す個人開発プロダクトです。

服の登録時には AI 画像解析を利用し、一着ずつ情報を入力する負担の軽減を目指します。<br/>
コーディネート提案には生成 AI を活用し、日々の服選びを支援します。

このリポジトリでは、**生成 AI をフル活用した企画・要件定義・設計・実装・検証の過程**も公開していきます。<br/>
現在は要件定義・設計段階であり、記載の機能には未実装・検討中のものが含まれます。

## 📋 目次

- [主な機能（構想）](#-主な機能構想)
- [技術スタック](#-技術スタック)
- [アーキテクチャと開発方針](#-アーキテクチャと開発方針)
- [プロジェクト構成](#-プロジェクト構成)
- [ドキュメント・開発状況](#-ドキュメント開発状況)
- [開発環境構築手順](#-開発環境構築手順)
- [ライセンス](#-ライセンス)

## ✨ 主な機能（構想）

| 領域 | 概要 |
|:---|:---|
| **クローゼット管理** | 服の登録・分類・検索・画像解析。 |
| **コーディネート提案** | 天候や手持ちの服を考慮した AI 提案と再提案。 |
| **着用履歴管理** | 着用したアイテム、履歴、着用時の評価の管理。 |
| **ユーザー管理** | ソーシャルログインと利用設定の管理。 |
| **ファッション情報連携** | 外部の商品情報を参照・連携する機能の検討。 |
| **管理サイト** | 管理者向けの Web サイト（ユーザー・マスター・システムの管理）。 |

> [!NOTE]
> 利用者向けの機能はスマホアプリで、管理者向けの機能は Web の管理サイトで提供します。<br/>
> 機能の詳細と初期リリース範囲は検討中です。<br/>
> コーディネート提案結果の永続保存は予定しておらず、再提案時の比較に必要な直近の結果を一時保持する方針です。

## 🛠️ 技術スタック

| 領域 | 技術・サービス |
|:---|:---|
| Web フロントエンド（管理サイト） | TypeScript / React / Next.js / Tailwind CSS / Lucide |
| モバイル | TypeScript / React Native / Expo |
| バックエンド | TypeScript / Hono / Drizzle ORM |
| データベース | MySQL |
| キャッシュ | Valkey |
| AI | Google Gemini API |
| API / 認証・認可 | OpenAPI / 自作の認可サーバーを利用 |
| クラウド構成（設計のみ） | AWS Lambda / API Gateway / RDS / ElastiCache / S3 |
| ローカル開発 | Docker / LocalStack |
| インフラ設計 | Terraform |
| テスト | Vitest / Playwright（Web）/ Jest・Testing Library（スマホ） |
| プロジェクト管理 | GitHub Projects |

> [!IMPORTANT]
> AWS 上の Develop / Staging / Production 環境は理想構成の**設計対象**ですが、実際の AWS デプロイ環境の構築やデプロイ機能の実装は予定していません。

## 🏗️ アーキテクチャと開発方針

### プロダクトと認証・認可

cloop は、自作の[認可サーバー](https://github.com/bobtabo/authorization)を利用するクライアントサービスとして開発します。<br/>
認可サーバーと cloop は独立したサービスとして扱い、トークンを用いて認証・認可を行う構想です。

将来的にはマルチテナント・マルチプロダクトに対応する共通プラットフォームも視野に入れています。<br/>
ただし、**cloop 自体は個人向けのプロダクト**であり、共通プラットフォームの実装は現時点の対象外です。

### 実装と公開の範囲

- アプリケーションはローカル環境で実装・動作検証を行う方針です。
- AWS の Dev / Stg / Prd を想定したインフラの理想構成を検討・設計します。
- 本番デプロイ用の Terraform や CD の実装は対象外です。
- 生成 AI を開発に活用し、採用技術や設計判断、試行錯誤も記録します。
- ソースコードは MIT ライセンスで公開しますが、第三者向けの運用環境やサポートは提供しません。

### コーディング規約

バックエンド・Web・スマホ・共通パッケージで共通の決まりです。

#### ファイルの分け方

- **`index.ts` はエクスポート専用**にします。実装・型定義は書かず、ほかのファイルを再エクスポートするだけにします（例：`packages/shared/src/date/index.ts` は `jst-date.ts` を再エクスポートするだけ）
- **実装・型定義は、責務が分かる名前のファイル**に置きます（例：`error-messages.ts`・`validate-request.ts`・`wear-record.ts`）
- **関連する型定義は、無理に 1 つずつのファイルに分けなくてよい**です（例：着用履歴の型をまとめた `wear-record.ts`）
- 自動生成のファイル（`packages/api/src/generated`・`apps/backend/src/infrastructure/model`）は対象外です。ルーティングの画面のファイル（Expo Router の `apps/mobile/src/app/**`、Next.js の `apps/frontend/src/app/**`）は、ファイルの名前が画面のパス・役割を表す決まりのため対象外です

#### テストの置き場所

- **テストのコードは、`src/` と同じ階層の `tests/` に置きます**。`src/` には実装のコードだけを置きます
- `tests/` の下は、原則としてテストの対象のディレクトリ構成に合わせます（例：`apps/backend/src/support/cache/keys.ts` のテストは `apps/backend/tests/support/cache/keys.test.ts`）
- テスト専用の偽物・ヘルパー・セットアップも `tests/` に置きます（例：`apps/backend/tests/helpers/`・`apps/backend/tests/integration/`・`apps/mobile/tests/setup.ts`）
- 開発用のスクリプト（`scripts/`）のテストは `tests/scripts/` に置きます
- E2E テストは `apps/frontend/e2e/` に置きます

#### コメントの書き方

TypeScript のファイルは、すべて次の形でコメントを書きます（OpenAPI から生成する `packages/api/src/generated` は除きます）。

- **ファイルコメント**：ファイルの先頭に、次のブロックコメントを置きます（DBML から生成するモデルも、生成スクリプトが付けます）

  ```ts
  /**
   * This is a program developed by BobTabo.
   *
   * Copyright (c) 2026 BobTabo. All Rights Reserved.
   */
  ```

- **クラス・インタフェース**：TSDoc で「○○クラスです。」「○○インターフェースです。」と書き、`@author` を付けます
- **メソッド・関数**：TSDoc で「○○します。」「○○を返します。」と書き、引数は `@param 名前 - 説明`、戻り値は `@returns`、投げる例外は `@throws` に書きます。コンストラクターは「コンストラクタです。」と書きます
- **インタフェース・親クラスのメソッドの実装**：説明を繰り返さず、`{@inheritDoc UserRepository.findById}` で元の説明を引き継ぎます
- テストのファイルは、ファイルコメントだけを書きます

## 📁 プロジェクト構成

本プロジェクトはモノレポで構成します。

```text
cloop/
├── .claude/                   # Claude Code のスキル・設定
├── .devin/                    # Devin の設定
├── .github/                   # GitHub Actions（CI・API 仕様の公開）、Issue テンプレート
├── apps/
│   ├── frontend/              # 管理サイト（Web）
│   ├── mobile/                # モバイルアプリケーション
│   └── backend/               # API
├── packages/                  # 共通パッケージ
├── infra/
│   ├── docker/
│   │   └── local/             # ローカル開発環境（Docker）
│   └── terraform/
│       ├── modules/           # 共通モジュール
│       └── environments/      # 環境別構成（設計のみ）
│           ├── local/         # LocalStack
│           ├── develop/
│           ├── staging/
│           └── production/
├── eslint/                    # ESLint の独自ルール（コメントの書き方。AGENTS.md の決まりを確かめる）
├── tests/
│   └── eslint/                # ESLint の独自ルールのテスト（pnpm test:eslint）
├── docs/
│   ├── api-spec/              # API 仕様（OpenAPI）
│   ├── database/              # データベース設計（DBML）
│   └── ui-flow/               # スマホアプリの画面フロー（UI フロー閲覧ツール）
├── AGENTS.md                  # 実装の決まり（AI の実装・レビューで共通。cubic・Codex・Claude Code・Devin が参照）
├── CLAUDE.md                  # Claude Code 固有の指示（AGENTS.md を読み込む）
├── cubic.yaml                 # cubic（AI レビュー）の設定
├── README.md
└── LICENSE
```

各ディレクトリの詳細は、それぞれの README を参照してください。

| ディレクトリ | 内容 | ドキュメント |
|:---|:---|:---|
| **`apps/frontend/`** | 管理サイト（React / Next.js） | [README.md](./apps/frontend/README.md) |
| **`apps/mobile/`** | モバイルアプリケーション（React Native / Expo） | [README.md](./apps/mobile/README.md) |
| **`apps/backend/`** | API（Hono / Drizzle ORM） | [README.md](./apps/backend/README.md) |
| **`packages/`** | 共通パッケージ | [README.md](./packages/README.md) |
| **`infra/docker/`** | ローカル開発環境（Docker） | [README.md](./infra/docker/README.md) |
| **`infra/terraform/`** | Terraform IaC 定義（環境別） | [README.md](./infra/terraform/README.md) |
| **`docs/api-spec/`** | API 仕様（OpenAPI）& Swagger UI | [README.md](./docs/api-spec/README.md) |
| **`docs/database/`** | データベース設計（DBML）。ER 図・テーブル定義書・Drizzle ORM のスキーマの生成元 | [README.md](./docs/database/README.md) |
| **`docs/ui-flow/`** | スマホアプリの画面フロー（UI フロー閲覧ツール） | [README.md](./docs/ui-flow/README.md) |

## 📚 ドキュメント・開発状況

| リソース | 内容 |
|:---|:---|
| [GitHub Projects](https://github.com/users/bobtabo/projects/3/views/1) | 開発タスクと進捗の管理。 |
| [note（開発記録）](https://note.com/_bobtabo_/m/m701ac19e7dee) | 企画から開発までの試行錯誤を記事で公開。 |
| [認可サーバー](https://github.com/bobtabo/authorization) | 本プロダクトが利用する独立した認証・認可基盤。 |

## 🚀 開発環境構築手順

ルートの README には、通しの手順だけを書きます。各手順の詳しい説明は、リンク先の README を参照してください。<br/>
コマンドは、特に書かない限りリポジトリのルートで実行します。

### 前提

次のツールを入れておきます。

| ツール | 用途 |
|:---|:---|
| Node.js 24（`.nvmrc`）・pnpm | アプリのビルド・実行 |
| Docker（Docker Desktop） | MySQL・Valkey・LocalStack のコンテナ |
| Terraform | LocalStack に API Gateway・Lambda・S3・SQS を作る |
| AWS CLI | 認可サーバーの API Gateway の ID を取る |
| Xcode・Android Studio | スマホアプリのシミュレーター・エミュレーター（スマホアプリを動かすときだけ） |
| ngrok | スマホの実機から接続する（実機で動かすときだけ） |

ホストのポート 3001（管理サイト）・3307（MySQL）・6380（Valkey）・4567（LocalStack）・8787（バックエンド）を使います。

外部のサービスは、試す機能に合わせて用意します。無いものは、ログインできない・偽物（スタブ）で動くなど、その機能だけが使えません。

| サービス | 使う機能 | 詳しい手順 |
|:---|:---|:---|
| Google Cloud Console（管理サイト用の「ウェブ アプリケーション」のクライアント） | 管理サイトのログイン | [`apps/frontend/`](./apps/frontend/README.md) |
| 認可サーバー（[authorization](https://github.com/bobtabo/authorization)） | スマホアプリのログイン（JWT の発行・検証） | [`infra/docker/`](./infra/docker/README.md) |
| Google・LINE・Amazon のローカル用のアプリ | スマホアプリのソーシャルログイン | [#152](https://github.com/bobtabo/cloop/issues/152) |
| Slack App | 管理サイトの利用申請の通知・Slack からの承認 | [`apps/backend/`](./apps/backend/README.md) |
| Gemini API | AI 画像解析・コーディネート提案 | [`apps/backend/`](./apps/backend/README.md) |
| 楽天市場・Yahoo!ショッピング | 商品検索 | [`apps/backend/`](./apps/backend/README.md) |

### 1. リポジトリのクローン

```bash
git clone https://github.com/bobtabo/cloop.git
cd cloop
```

### 2. 依存パッケージのインストール

```bash
pnpm install
```

### 3. 環境変数の設定

`infra/docker/local/.env` と `apps/backend/.env` を作り、管理サイト・スマホアプリの `.env.local` をコピーします（どれもコミットしません）。

```bash
pnpm local env
cp apps/frontend/.env.example apps/frontend/.env.local
cp apps/mobile/.env.example apps/mobile/.env.local
```

用意した外部のサービスの値を書きます。

- `apps/backend/.env`：`GOOGLE_ADMIN_CLIENT_ID`・`GOOGLE_ADMIN_CLIENT_SECRET`（管理サイトのログイン）、`SLACK_*`・`GEMINI_*`・`RAKUTEN_*`・`YAHOO_CLIENT_ID`・ソーシャルログインの値（使うときだけ）
- `apps/frontend/.env.local`：`NEXT_PUBLIC_GOOGLE_CLIENT_ID`（`GOOGLE_ADMIN_CLIENT_ID` と同じ値）
- `apps/mobile/.env.local`：接続先の URL・ソーシャルログインのクライアント ID（使うときだけ）

> 各値の意味は、[`apps/backend/`](./apps/backend/README.md)・[`apps/frontend/`](./apps/frontend/README.md)・[`apps/mobile/`](./apps/mobile/README.md) の「環境変数」を参照してください。

### 4. コンテナの起動

MySQL・Valkey・LocalStack を起動し、LocalStack に API Gateway・Lambda（API・ワーカー）・S3・SQS を作ります。

```bash
pnpm local up
pnpm local check   # API Gateway → Lambda を通してヘルスチェックを呼ぶ
```

> 停止・再開・破棄は [`infra/docker/`](./infra/docker/README.md) を参照してください。

### 5. 認可サーバーとの接続（スマホアプリのログインを試すときだけ）

認可サーバーを起動してから、その API Gateway の URL を `apps/backend/.env` に書き込みます。認可サーバーに cloop をクライアントとして登録して得た `AUTH_CLIENT_IDENTIFIER`・`AUTH_CLIENT_TOKEN` も書き、Lambda に反映します。

```bash
pnpm local:auth
pnpm local deploy
```

> 詳しくは [`infra/docker/`](./infra/docker/README.md) の「認可サーバーとの接続」を参照してください。

### 6. データベースの準備

マイグレーションを適用し、開発用のデータを入れます。

```bash
pnpm --filter @cloop/backend db:migrate
pnpm --filter @cloop/backend db:seed
```

> 詳しくは [`apps/backend/`](./apps/backend/README.md) の「データベースの準備」を参照してください。

### 7. バックエンドの起動

ホストで API を動かします（`http://localhost:8787/api/health` で確かめられます）。`.env` を変えたときは、起動し直します。

```bash
pnpm backend
```

非同期のジョブ（画像解析・提案・Slack への通知）は、LocalStack のワーカーの Lambda が処理します。`.env` やワーカーのコードを変えたときは、`pnpm local deploy` で反映します。

### 8. 管理サイトの起動と、最初の Administrator の登録

別のターミナルで管理サイトを起動し、`http://localhost:3001` を開きます。

```bash
pnpm frontend
```

Google でログインすると、アカウントが利用申請中（Guest）で登録されます。最初の Administrator は、次のコマンドで登録します（2 人目からは、管理サイト・Slack で利用承認します）。

```bash
pnpm --filter @cloop/backend admin:bootstrap --email <ログインした Google のメールアドレス>
```

管理サイトを読み込み直すと、業務のメニューと「アカウント管理」が出ます。

> 詳しくは [`apps/frontend/`](./apps/frontend/README.md) を参照してください。

### 9. スマホアプリの起動

別のターミナルで Expo の開発サーバーを起動し、`i`（iOS のシミュレーター）・`a`（Android のエミュレーター）で開きます。iOS のシミュレーターは、ホストのバックエンド（`http://localhost:8787/api`）につなぎます。

```bash
pnpm mobile
```

> 実機・Android のエミュレーターからの接続（ngrok）と、ソーシャルログインの設定は [`apps/mobile/`](./apps/mobile/README.md) を参照してください。

## 📄 ライセンス

本プロジェクトは [MIT License](./LICENSE) で公開しています。

ソフトウェアは現状有姿で提供され、動作保証・保守・サポートは行いません。<br/>
利用・改変・再配布・商用利用にあたっては、ライセンス本文を確認してください。
