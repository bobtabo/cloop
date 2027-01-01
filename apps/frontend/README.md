<p align="center">
<a href="https://react.dev/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original-wordmark.svg" height="72" alt="React"></a>
&nbsp;&nbsp;
<a href="https://nextjs.org/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/nextjs/nextjs-original-wordmark.svg" height="72" alt="Next.js"></a>
&nbsp;&nbsp;
<a href="https://www.typescriptlang.org/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg" height="72" alt="TypeScript"></a>
&nbsp;&nbsp;
<a href="https://tailwindcss.com/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tailwindcss/tailwindcss-original.svg" height="72" alt="Tailwind CSS"></a>
&nbsp;&nbsp;
<a href="https://vitest.dev/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vitest/vitest-original.svg" height="72" alt="Vitest"></a>
&nbsp;&nbsp;
<a href="https://playwright.dev/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/playwright/playwright-original.svg" height="72" alt="Playwright"></a>
</p>

<p align="center">
<a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black" alt="React 19.3"></a>
<a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16.5"></a>
<a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript 6.0"></a>
<a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.3"></a>
<a href="https://vitest.dev/"><img src="https://img.shields.io/badge/Vitest-5.1-6E9F18?logo=vitest&logoColor=white" alt="Vitest 5.1"></a>
<a href="https://playwright.dev/"><img src="https://img.shields.io/badge/Playwright-1.66-2EAD33" alt="Playwright 1.66"></a>
</p>

## :book: 概要

cloop の **管理サイト**（cloop Admin Console）の実装です。<br/>
管理者が、ユーザー・コンテンツ（お知らせ・利用規約・プライバシーポリシー）・管理サイトのアカウント・メンテナンスを管理する画面を提供します。<br/>
利用者向けの画面は、スマホアプリ（`apps/mobile`）だけで提供します。

> [!NOTE]
> 現在は、Google のログイン・ホーム・管理サイトの枠（ロゴ・サイドバー・アカウントのメニュー）と、各メニューの画面を実装しています。<br/>
> ログイン・ログアウト・ログイン中の管理者・利用申請は、バックエンドの Admin API（`/api/admin/...`）につないでいます。<br/>
> ほかのメニューの画面は、表示を確かめるためのモック（仮のデータで、操作は保存しない）です。<br/>
> スマホアプリから開く、利用規約・プライバシーポリシーのページも、ここに置いています。

## :building_construction: アーキテクチャ

**Feature-Based ＋ Custom Hooks** 構成です（[#16](https://github.com/bobtabo/cloop/issues/16)）。<br/>
静的エクスポートで配信します。PC 向け（横幅 1024px 以上）の画面です。

```text
ブラウザ
    │
    ▼
Next.js App Router（app/）
    │  ページルーティング
    ▼
Component
    │  UI レンダリング
    ▼
Custom Hook
    │  状態管理（ログイン中のアカウント・サイドバーの開閉・メニューの開閉・利用申請など）
    ▼
API クライアント（@cloop/api）
    │  Admin API（クッキーで認証）
```

### 認証

- ログインは Google だけです。ボタンで Google の認可画面へ移り（PKCE・state・nonce を付ける）、`/auth/callback` に戻ってきたら、認可コードを Admin API（`POST /admin/auth/login`）に送ります。
- バックエンドがログイン状態を HttpOnly のクッキーで返し、ホームへ移ります。初めてログインしたアカウントは、利用申請中（権限 `guest`）で登録されます。拒否・削除されたアカウントは、文言とログインの画面へ戻るリンクを出します。
- ログインしたあとの画面は、開くたびにログイン中のアカウント（`GET /admin/auth/me`）を確かめ、ログインしていなければログインの画面へ戻ります。アカウントのメニューには、Google の名前とアバターを出します。
- 権限でメニューを出し分けます（`features/console/lib/role.ts`）。Guest にはホームだけを出し、ホームに利用申請中であることを出します。権限の無い画面を開いても、中身を出しません（業務の API は、バックエンドでも拒みます）。
- 最初の Administrator は、バックエンドのコマンド（`admin:bootstrap`）で登録します。2 人目からは、Administrator が「利用申請」の画面か Slack で承認します（[`apps/backend`](../backend/README.md)）。

## :file_folder: ディレクトリ構成

```text
apps/frontend/
├── public/brand/               # ロゴ（横長のロゴ logo.png・C のエンブレム emblem.png）
├── src/
│   ├── app/                    # ルーティング（App Router）
│   │   ├── layout.tsx          # 文字（Noto Sans JP）
│   │   ├── globals.css         # デザインのトークン（Tailwind CSS の @theme）
│   │   ├── page.tsx            # ログイン
│   │   ├── auth/callback/      # Google の認可画面から戻る画面
│   │   ├── (console)/          # ログインしたあとの画面（枠は layout.tsx）。メニューの画面は、パスと同じ名前のディレクトリ
│   │   └── terms/・privacy/    # 利用規約・プライバシーポリシー（スマホアプリが開く）
│   ├── features/               # 機能ごとのコード（components・hooks・types・lib）
│   │   ├── auth/               # ログインの画面・Google の認可（lib/authorization.ts）・戻ってきたときのログイン
│   │   ├── console/            # 管理サイトの枠（上部・サイドバー・アカウントのメニュー）・ログイン中のアカウント（hooks/useAdminSession.ts・useAdminAccount.ts）と、メニューの一覧（lib/menu.ts）・権限の判定（lib/role.ts）
│   │   ├── home/               # ホーム
│   │   ├── user/               # ユーザー管理（モック）
│   │   ├── content/            # お知らせ・利用規約・プライバシーポリシーの編集（モック）
│   │   ├── staff/              # アカウント一覧（モック）
│   │   ├── approval/           # 利用申請（アカウントの承認・拒否）・承認履歴（モック）
│   │   ├── maintenance/        # メンテナンス管理（モック）
│   │   ├── debug/              # デバッグ（Slack 通知：ダミーのアカウントで利用申請し、Slack の利用承認を試す）
│   │   └── policy/             # 利用規約・プライバシーポリシー（スマホアプリが開くページ）
│   └── shared/                 # どの機能にも属さない共通処理
│       ├── api/                # API の URL と API クライアント
│       ├── components/         # 画面の部品（ロゴ・エンブレム・見出し・バッジ・絞り込みなど）
│       └── lib/                # 小さな関数・共通の見た目（ui-styles.ts）
├── tests/                      # 単体テスト（src/ と同じ構成）と準備（setup.ts）
├── e2e/                        # E2E テスト（Playwright）
└── scripts/
    └── serve-static.mjs        # 静的エクスポートの配信（E2E 用）
```

| ディレクトリ                       | 責務                                    |
| ---------------------------------- | --------------------------------------- |
| `src/app`・`features/*/components` | 画面（Presentation）                    |
| `features/*/hooks`                 | 状態管理・画面のロジック（Application） |
| `features/*/types`                 | 型（Domain）                            |

### デザイン

色・文字は `src/app/globals.css` の `@theme` に置いています。<br/>
背景・文字・ブランドの色は、スマホアプリのテーマ（`apps/mobile/src/shared/theme`）と同じ値です。

| トークン | Tailwind のクラスの例                                                                                |
| -------- | ---------------------------------------------------------------------------------------------------- |
| 色       | `bg-background`・`bg-surface`・`text-text-muted`・`text-primary`・`bg-primary-soft`・`border-border` |
| 影       | `shadow-soft`・`shadow-control`                                                                      |
| 文字     | Noto Sans JP（`next/font` で取り込み、自前で配信する）                                               |

### メニュー

サイドバーのメニューは `features/console/lib/menu.ts` の 1 か所で決め、メニュー・画面のパス・権限に使います。

| 親のメニュー                            | 子のメニュー（パス）                                                                                 | 使える権限                                                     |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| ユーザー管理（`/users`）                | （無し）                                                                                             | Operator 以上                                                  |
| コンテンツ管理                          | お知らせ（`/announcements`）・利用規約（`/policy-terms`）・プライバシーポリシー（`/policy-privacy`） | Operator 以上                                                  |
| アカウント管理                          | アカウント一覧（`/staffs`）・利用申請（`/approvals`）・承認履歴（`/approval-history`）               | Administrator                                                  |
| メンテナンス管理（`/maintenance`）      | （無し）                                                                                             | Administrator                                                  |
| デバッグ > Slack 通知（`/debug-slack`） | （無し）                                                                                             | Administrator（`NEXT_PUBLIC_ADMIN_DEBUG=true` のときだけ出す） |

- 利用申請・デバッグのほかの画面はモックです（仮のデータで、操作は保存しません）。
- デバッグのメニューは、子のメニューに分けます。Slack 通知の画面では、ダミーのアカウントで利用申請し、Slack の利用承認を試せます（バックエンドの `ADMIN_DEBUG=true` も要ります）。

- 子が 1 つのメニューは、親を開かずに、その画面へ直接移ります。
- 親のメニューは、1 つだけ開くアコーディオンです。最初は、いまの画面を持つ親のメニューを開きます。
- 選んでいるメニューを目立たせます（親のメニューを閉じているときは、親のメニューを目立たせます）。
- サイドバーは折りたためます。折りたたむとアイコンだけを出し、親のメニューを押すと、広げて開きます。
- 右上のアカウントのメニューは、アバター・名前・ログアウトを出します。外を押す・Esc キーで閉じます。
- 上部の左端に、いまの環境のバッジ（Staging・Develop・Local）を出します。環境は `NEXT_PUBLIC_APP_ENV` で決め、本番（`production`）と、設定が無いときは出しません。

## :package: 主要パッケージ

| パッケージ                         | 用途                                                       |
| ---------------------------------- | ---------------------------------------------------------- |
| `next`                             | フレームワーク（App Router・静的エクスポート）             |
| `react`                            | UI ライブラリ                                              |
| `tailwindcss`                      | ユーティリティファースト CSS                               |
| `lucide-react`                     | アイコン                                                   |
| `@cloop/api`                       | API の型・API クライアント・エラーの文言（共通パッケージ） |
| `vitest`・`@testing-library/react` | 単体テスト                                                 |
| `@playwright/test`                 | E2E テスト                                                 |

## :rocket: セットアップ

### 1. 依存パッケージのインストール

Node.js はリポジトリのルートの `.nvmrc`（24 系）に合わせます。リポジトリのルートで実行します。

```bash
pnpm install
```

### 2. 環境変数

`.env.example` をコピーして `.env.local` を作り、管理サイト専用の Google のクライアント ID（`NEXT_PUBLIC_GOOGLE_CLIENT_ID`、バックエンドの `GOOGLE_ADMIN_CLIENT_ID` と同じ値）を書きます。<br/>
Google のクライアントには、承認済みの JavaScript 生成元に `http://localhost:3001`、リダイレクト URI に `http://localhost:3001/auth/callback` を登録します。

```bash
cp apps/frontend/.env.example apps/frontend/.env.local
```

### 3. 起動

バックエンド（`http://localhost:8787`）を動かしてから、リポジトリのルートで実行し、`http://localhost:3001` を開きます。

```bash
pnpm frontend
```

ビルド（静的エクスポート）は `pnpm --filter @cloop/frontend build` で、`out/` に出力されます。

Next.js の開発サーバーは、AI 向けの注意書き（`apps/frontend/AGENTS.md`）を自動で作ります。cloop では AI 向けの決まりをルートの `AGENTS.md` だけに書くため、`next.config.ts` の `agentRules: false`・`experimental.agentUpgrade: false` で作らせないようにしています。

## :test_tube: テスト

単体テスト（画面の部品・Hooks・メニュー）は Vitest と Testing Library、E2E テストは Playwright で動かします（[#52](https://github.com/bobtabo/cloop/issues/52)）。

```bash
pnpm --filter @cloop/frontend test       # 単体テスト
pnpm --filter @cloop/frontend test:e2e   # E2E テスト（ビルドしてから動かす）
```

- E2E テストは、ビルドした静的エクスポートに対して、PC（Chrome）の幅で動かします。初めて動かすときは `pnpm --filter @cloop/frontend exec playwright install chromium` でブラウザを入れます。
- Google の認可画面と Admin API はテストの中で代わりに応答し（バックエンドは動かさない）、ログインからホームへ進み、メニューで画面を移り、ログアウトで戻るまでを通します。ログインしていないとき・管理者でないときも確かめます。

## :movie_camera: デモ動画（GIF）の生成

検討中です。

### 前提

検討中です。

### 1. デモ動画の録画

検討中です。

### 2. GIF 変換

検討中です。

## :whale: Docker

検討中です。
