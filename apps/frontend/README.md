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

cloop の **Web フロントエンド** 実装です。

手持ちの服の管理（クローゼット管理）、AI によるコーディネート提案、着用履歴の管理、ユーザー管理などの画面を提供します。<br/>
画面の構成・見た目はスマホアプリ（`apps/mobile`）と同じにします（[#41](https://github.com/bobtabo/cloop/issues/41)）。

> [!NOTE]
> 現在は土台（デザイン・共通の部品・レイアウト・API 接続・ログインの状態）と、ログイン・マイページ・利用規約などの固定のページ・クローゼット（一覧・詳細・編集・商品情報）・アイテム登録（画像の選択から AI 画像解析・登録まで）・ホーム（天気予報）・コーディネート提案（再提案・差し替え・提案からの着用履歴の登録）・着用履歴（登録・一覧・カレンダー・詳細・編集・評価・削除）までを実装しています。

## :building_construction: アーキテクチャ

**Feature-Based ＋ Custom Hooks** 構成です（[#16](https://github.com/bobtabo/cloop/issues/16)）。<br/>
静的エクスポートした Client Components が、ブラウザから直接バックエンドの API を呼びます。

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
    │  状態管理・副作用
    ▼
API クライアント（@cloop/api）
    │  ログイン状態のクッキーを送り、401 ならログインし直す
    ▼
バックエンド API
```

## :file_folder: ディレクトリ構成

```text
apps/frontend/
├── src/
│   ├── app/                    # ルーティング（App Router）
│   │   ├── layout.tsx          # 文字（Noto Sans JP）・全体の状態（providers.tsx）
│   │   ├── globals.css         # デザインのトークン（Tailwind CSS の @theme）
│   │   ├── login/              # ログイン
│   │   ├── auth/callback/      # ソーシャルログインの認可画面からの戻り先
│   │   ├── terms/・privacy/    # 利用規約・プライバシーポリシー（ログインしなくても開ける）
│   │   └── (tabs)/             # ログイン後のタブの画面（ホーム・クローゼット・着用履歴・マイページ）。アイテム詳細は closet/item?id=、登録は closet/new、提案は suggest、着用履歴の登録は history/new、詳細は history/record?id=
│   ├── features/               # 機能ごとのコード（components・hooks・types・api）
│   │   ├── auth/               # ログインの状態（セッションは @cloop/api の createSession）とソーシャルログイン（lib/ に認可の URL・PKCE）
│   │   ├── closet/             # クローゼット（一覧・絞り込み・アイテム詳細・編集・商品情報。アイテムを選ぶダイアログ・サムネイルは提案・着用履歴と共通）
│   │   ├── registration/       # アイテム登録（lib/ に画像の JPEG への変換・署名付き POST のアップロード・解析の依頼）
│   │   ├── home/               # ホーム（天気予報と提案への入口）
│   │   ├── weather/            # 天気予報（ホーム・提案の条件で使う）
│   │   ├── suggestion/         # コーディネート提案（条件・提案結果・再提案・着用履歴の登録）
│   │   ├── history/            # 着用履歴（一覧・カレンダー・詳細・登録・編集・評価・削除。評価の入力欄は提案と共通）
│   │   ├── mypage/             # マイページ（利用設定・ログイン方法・ログアウト・退会）
│   │   └── policy/             # 利用規約・プライバシーポリシー
│   └── shared/                 # アプリ内の共通処理
│       ├── components/         # 画面の部品
│       ├── hooks/              # 共通の Hooks（通信の状態・今日の日付・画面を開いているかなど）
│       ├── api/                # API の URL
│       └── lib/                # 小さな関数・ジョブの完了を待つ処理（job.ts）
├── tests/                      # 単体テスト（src/ と同じ構成）と準備（setup.ts）
├── e2e/                        # E2E テスト（Playwright）
└── scripts/
    └── serve-static.mjs        # 静的エクスポートの配信（E2E 用）
```

| ディレクトリ | 責務 |
|---|---|
| `src/app`・`features/*/components` | 画面（Presentation） |
| `features/*/hooks` | 状態管理・画面のロジック（Application） |
| `features/*/types` | 型（Domain） |
| `features/*/api`・`shared/api` | API の呼び出し（Infrastructure） |

### デザイン

色・文字・余白・角丸・影は、スマホアプリのテーマ（`apps/mobile/src/shared/theme`）の値を `src/app/globals.css` の `@theme` に写しています（[#41](https://github.com/bobtabo/cloop/issues/41)）。<br/>
値を変えるときは、スマホアプリのテーマも合わせてください。

| トークン | Tailwind のクラスの例 | 補足 |
|---|---|---|
| 色 | `bg-background`・`text-primary`・`border-border-soft` | スマホの `colors` の名前をケバブケースにしたもの |
| 文字の大きさ | `text-xs`〜`text-xl`・`text-xxl`・`text-title`・`text-display` | `rem` で持ち、ブラウザの文字の大きさの設定に従う |
| 余白 | `p-1`（4px）・`gap-2`（8px）・`px-4`（16px） | Tailwind の既定（1 = 4px）のまま |
| 角丸 | `rounded-sm`（8px）〜`rounded-2xl`（24px）・`rounded-full` | |
| 影 | `shadow-card`・`shadow-overlay` | |
| 画面の最大幅 | `max-w-app` | PC では 1 カラムを中央に置く |

### 共通の部品

スマホアプリの共通の部品と、見た目・動きを揃えています。仕組みが違うため、部品そのものは共有しません（[#19](https://github.com/bobtabo/cloop/issues/19)）。

| 部品 | 使う場面（[#41](https://github.com/bobtabo/cloop/issues/41)） |
|---|---|
| `Button`・`IconButton` | ボタン。送信中（`busy`）は押せない。`submit` を付けると、オフラインのあいだ押せない |
| `Dialog`・`ConfirmDialog` | ダイアログ・取り消せない操作の確認 |
| `LoadingOverlay` | 同期の処理（保存など）の読み込みの表示 |
| `AiProgress` | 非同期のジョブ（画像解析・提案）の進み具合 |
| `ToastProvider`・`useToast` | 成功の短い通知 |
| `TextField` | 入力欄（形式の検証のエラーを入力欄の下に出す） |
| `EmptyState`・`ErrorState`・`OfflineBanner` | 空の表示・エラーと再試行・オフラインの表示 |
| `AppShell`・`TabBar` | 画面の土台と下部のナビゲーション |

### API とログインの状態

- API クライアントは `@cloop/api` を使い、`useApi()` で取り出します。ログイン状態は HttpOnly のクッキーで持ち、JavaScript からは読みません（[#28](https://github.com/bobtabo/cloop/issues/28)）。
- ページを開いたら、クッキーのログイン状態を確かめて（`GET /auth/me`）戻します。通信の失敗などで確かめられなかったときは、再試行の操作を出します。
- API が `401` を返し、取り直しも拒否されたら、ログイン画面へ戻して「もう一度ログインしてください」と出します。
- ログインが必要な画面は `RequireAuth` で囲みます（`(tabs)/layout.tsx`）。
- エラーの文言と次の操作は `describeApiError`、参照の自動の再試行は `readWithRetry`（どちらも `@cloop/api`）を使います（[#33](https://github.com/bobtabo/cloop/issues/33)）。

### ソーシャルログイン

- Google・LINE・Amazon とも、認可コードフローに PKCE（S256）を加えて使います。Web アプリは画面の遷移で認可画面を開き、`/auth/callback` に戻ります（[#25](https://github.com/bobtabo/cloop/issues/25)）。
- 開く前に `state`・PKCE の値（Google・LINE は `nonce` も）を作り、戻るまで `sessionStorage` に置きます。戻ったら `state` を照らし合わせ、一致しなければ API を呼ばずにエラーにします。値は 1 回使ったら消します。
- 認可コードのトークンへの交換と検証はバックエンドが行います。Web アプリにはクライアント ID だけを置きます（`NEXT_PUBLIC_*`）。
- 同じ流れを、ログイン・プロバイダーの追加（マイページ）・退会の再認証で使います。認可画面でキャンセルしたときは、エラーにせず元の画面へ戻ります。

| 目的 | 戻ったあと |
|---|---|
| ログイン | `POST /auth/login`。初回登録ならマイページの利用設定（活動地域の案内付き。スキップできる）へ、そうでなければホームへ |
| プロバイダーの追加 | `POST /providers/store`。マイページへ戻る。別のアカウントで使われている・同じ種類があるときは理由を出す |
| 退会 | `DELETE /auth/me/delete`。完了を出してから、ログイン画面へ進める |

### クローゼット

- 一覧は、キーワード・カテゴリー（複数）・お気に入りで絞り込み、カーソルで続きを読み込みます（「もっと見る」）。絞り込みを変えてから少し待って読み込むため、キーワードを打っているあいだは読み込みません（[#41](https://github.com/bobtabo/cloop/issues/41)）。
- アイテムがなければ「アイテムを登録しましょう」、絞り込んで 0 件なら「条件に合うアイテムがありません」と出します。
- アイテム詳細は `/closet/item?id=` です。静的エクスポートでは ID ごとのページを作れないため、パスではなくクエリで受け取ります。
- お気に入りは押したらすぐに表示を変え、失敗したら戻します（バージョンは使いません）。編集・削除・商品情報の取得と解除は、楽観排他ロックのバージョンを付けて送ります。`409` のときは最新の内容を読み込み直せます。
- 編集は、保存の前に共通の検証（`validateSchema`）で形式を確かめ、エラーは各入力欄の下に出します。柄・素材・生地の厚さ・サイズ・購入ショップ・メモは「その他の項目」としてたたんで出します。画像はいまの並び順のまま送ります。
- 商品情報の取得は、上書きの確認のあとに行います。商品情報の欄には出典（楽天市場・Yahoo!ショッピング）と取得日を出し、商品ページへのリンクは `http`・`https` のときだけ出します。連携の解除は、上書きした情報が戻らない旨を確認してから行います。

### アイテム登録

- 登録方法の選択 → 画像の確認 → 解析中 → 登録対象の選択 → 情報の確認・編集 → 登録完了、の順に 1 つの画面（`/closet/new`）で進めます（[#41](https://github.com/bobtabo/cloop/issues/41)）。
- 画像は「画像を選択」（`accept="image/*"`。スマートフォンのブラウザでは OS の選択画面からカメラも使える）で、一度に 10 枚まで選べます。
- 選んだ画像は、ブラウザで長辺 2048 画素までに縮めた JPEG（画質 0.85）にします。描き直すため、EXIF（位置情報など）は含まれません。向きは撮影したときの向きを反映します。そのあと、`POST /uploads/store` で受け取った署名付き URL（POST）で、ストレージの一時領域に直接送ります（[#24](https://github.com/bobtabo/cloop/issues/24)）。
- 解析は `POST /item-analyses/store` でジョブを登録し、`GET /jobs/{job_id}` を 2 秒ごとに問い合わせます（[#13](https://github.com/bobtabo/cloop/issues/13)）。一時的な失敗（通信・5xx）では問い合わせを続け、3 分間問い合わせても完了しなければ失敗として再実行できるようにします（問い合わせ中に完了した結果は受け取ります）。ジョブの完了を待つ処理（`shared/lib/job.ts` の `waitForJob`）は、提案・再提案と共通です。
  - 解析の失敗は、送った画像のまま再実行できます。何も検出できなかったとき・画像を読み込めなかったときは、選び直しを案内します。
- 画像の変換は 1 枚ずつ行います（大きな画像をまとめて展開しないため）。
- 登録対象は、はじめは検出したものをすべて選んだ状態にします。ただし登録は一度に 10 件までのため、それを超えて検出したときは先頭の 10 件を選んだ状態にして 10 件まで選べるようにし、残りは続けて登録するよう案内します。情報の確認・編集では、クローゼットの編集と同じ入力欄（`ItemFields`）を使い、送る前に形式を確かめます。
- 登録（`POST /items/store`）は冪等キーを付けて送ります。登録できるまでは同じキーを使い続け、通信が切れたとき・同じ操作を処理中の 409 のときも同じキーで送り直します。二重の登録を防げるのは、サーバーが冪等キーの結果を保持できている場合です（保持先の Valkey に障害があるときは、サーバーはキーを使わずに処理します）。一時領域の画像がない（`image_not_found`）ときは、画像の選択からやり直します。

### ホーム

- 今日の天気予報（`GET /weather/forecast`。活動地域は利用設定のもの）を、出典（Open-Meteo）へのリンクとともに出します。活動地域が未設定（`region_not_set`）のときは、マイページでの設定を案内します。
- 「コーディネートを提案」から提案（`/suggest`）へ、ショートカットからクローゼット・アイテム登録・着用履歴へ進めます。

### コーディネート提案

- 条件 → 提案中 → 提案結果 → 着用履歴の登録 → 登録完了、の順に 1 つの画面（`/suggest`）で進めます（[#2](https://github.com/bobtabo/cloop/issues/2)・[#41](https://github.com/bobtabo/cloop/issues/41)）。
- 条件は、着用予定日（今日・明日）・活動地域（既定は利用設定）・着用シーン・着用したい／避けたいアイテム（それぞれ 10 件まで。もう一方で選んだものは選べない）です。選んだ日・地域の天気予報も出します。続きを見られる前回の提案結果（`GET /suggestions/current`。着用予定日が今日以降のもの）があれば、開けます。
- 提案（`POST /suggestions/store`）・再提案（`POST /suggestion-regenerations/store`）はジョブとして登録し、完了するまで問い合わせます。
- 提案結果では、全身コーディネートの案を切り替え、提案理由とカテゴリー別の候補を出します。
  - 候補を選ぶと、同じカテゴリーのアイテムと入れ替えます（画面の中だけ。「提案に戻す」で元に戻せる）。
  - 再提案は、全体・アイテムを指定して変える／残す・カテゴリーの候補の出し直しから選べます。再提案のあとは「元の提案に戻す」（`PATCH /suggestions/revert`）で初回の提案に戻せます。提案結果がなくなっていた（404）ときは、条件の入力からやり直します。
- 「この服装を着用履歴に登録」では、提案の着用予定日・活動地域・シーンと、差し替えたあとのアイテムで登録します（`POST /wear-records/store`）。評価（暑さ／寒さ・満足度・メモ）は任意です。着用日は今日以前に限るため、明日の提案は明日になってから登録できます。冪等キーは、登録できるまで同じものを使います。

### 着用履歴

- 一覧（`/history`）は着用日の新しい順に出し、カーソルで続きを読み込みます（「さらに読み込む」）。期間・着用シーン（複数）・アイテム（10 件まで）で絞り込めます。
- 評価していない履歴には、色だけでなく文字とアイコンで「未評価」の印を付けます（[#41](https://github.com/bobtabo/cloop/issues/41)）。履歴がなければ「着用した服を記録しましょう」と登録への案内を出します。
- 右上のアイコンで一覧とカレンダーを切り替えます。カレンダーは月ごとに `GET /wear-records/calendar` で読み込み、記録のある日を選ぶとその日の履歴を出します。今月より先へは進めません。
- 登録（`/history/new`）は、着用日（今日以前）・活動地域（既定は利用設定）・着用シーン・アイテム（30 件まで）と、任意の評価で行います。冪等キーは、登録できるまで同じものを使い、内容を変えたら作り直します。
- 詳細（`/history/record?id=`）では、着用情報と気象の観測値・着用アイテム・評価を出します。クローゼットから削除したアイテムは「（クローゼットに無いアイテム）」と出し、リンクにしません。気象を取得できていないときは、その旨を出します。
- 評価は、評価していなければ「評価する」、評価済みなら「評価を編集」から登録・編集します。着用情報の編集では、着用日・活動地域を変えると気象の観測値を取得し直す旨を出します。削除は確認してから行い、一覧へ戻ります。
- 評価・編集・削除は、楽観排他ロックのバージョンを付けて送ります。`409` のときは最新の内容を読み込み直せます。

### マイページ

- 上から、ユーザー（ログイン中のプロバイダーとアバター）・利用設定・ログイン方法・ログアウトと退会・規約のリンクを並べます（[#41](https://github.com/bobtabo/cloop/issues/41)）。
- アバターがないとき・読み込めないとき（Amazon・取得できない・URL の期限切れなど）は、既定のアイコンを出します。
- 利用設定は楽観排他ロックのバージョンを付けて保存します。活動地域を選ぶまでは保存できません。ほかの操作で変わっていたら（`409`）、最新の内容を読み込み直してから保存し直せます。
- 連携の解除・ログアウト・退会は、確認のダイアログを出します。最後のログイン方法は解除できず、理由を出します。
- 退会は、確認 → 連携しているプロバイダーでの再認証 → 完了の表示 → ログイン画面、の順にします（[#30](https://github.com/bobtabo/cloop/issues/30)）。
- 利用規約・プライバシーポリシーは固定のページです。文面は公開の前に作ります（[#50](https://github.com/bobtabo/cloop/issues/50)）。

## :package: 主要パッケージ

| パッケージ | 用途 |
|---|---|
| `next` | フレームワーク（App Router・静的エクスポート） |
| `react` | UI ライブラリ |
| `tailwindcss` | ユーティリティファースト CSS |
| `@cloop/api`・`@cloop/shared` | API の型・API クライアント・エラーの文言・区分値・日付（共通パッケージ） |
| `vitest`・`@testing-library/react` | 単体テスト |
| `@playwright/test` | E2E テスト |

状態管理のライブラリは使わず、React の Context と Hooks で持ちます。

## :rocket: セットアップ

### 1. 依存パッケージのインストール

Node.js はリポジトリのルートの `.nvmrc`（24 系）に合わせます。リポジトリのルートで実行します。

```bash
pnpm install
```

### 2. 環境変数の設定

ローカルのバックエンド（`http://localhost:8787/api`）につなぐときは不要です。ほかの API につなぐときは、`.env.example` をコピーして `.env.local` を作ります。

```bash
cp apps/frontend/.env.example apps/frontend/.env.local
```

| 変数 | 内容 |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | API の URL（末尾の `/api` まで）。ビルドした JavaScript に埋め込まれるため、秘密の値は入れない |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID`・`NEXT_PUBLIC_LINE_CHANNEL_ID`・`NEXT_PUBLIC_AMAZON_CLIENT_ID` | ソーシャルログインの Web のクライアント ID（バックエンドと同じ値）。未設定のプロバイダーはボタンを押せない |

ソーシャルログインのプロバイダーには、リダイレクト URI として `http://localhost:3001/auth/callback` を登録します。

ログイン状態のクッキーを送るため、Web アプリと API は同じサイトに置きます（ローカルは `localhost` どうし）。<br/>
バックエンドの `WEB_ORIGINS` に Web アプリのオリジン（`http://localhost:3001`）を入れてください。

### 3. 起動

リポジトリのルートで実行し、`http://localhost:3001` を開きます。

```bash
pnpm frontend
```

ビルド（静的エクスポート）は `pnpm --filter @cloop/frontend build` で、`out/` に出力されます。

## :test_tube: テスト

単体テスト（画面の部品・Hooks）は Vitest と Testing Library、E2E テストは Playwright で動かします（[#52](https://github.com/bobtabo/cloop/issues/52)）。

```bash
pnpm --filter @cloop/frontend test       # 単体テスト
pnpm --filter @cloop/frontend test:e2e   # E2E テスト（ビルドしてから動かす）
```

- E2E テストは、ビルドした静的エクスポートに対して、スマホ（Pixel 7）と PC（Chrome）の幅で動かします。初めて動かすときは `pnpm --filter @cloop/frontend exec playwright install chromium` でブラウザを入れます。
- バックエンドは起動しません。API は Playwright の通信の差し替え（`e2e/support/api.ts`）で、OpenAPI に沿った決まった応答を返します。
- 提案の E2E は、ホームの天気予報から提案し、候補を差し替えて着用履歴に登録するまで（API は差し替え）を通します。
- 着用履歴の E2E は、着用履歴タブからアイテムを選んで登録し、詳細で評価するまで（API は差し替え）を通します。
- アイテム登録の E2E は、本物の画像をブラウザで JPEG にし、署名付き URL への送信・解析のジョブ・登録まで（ストレージと API は差し替え）を通します。
- クローゼットの E2E は、一覧から詳細を開き、編集して保存するまでを通します。
- ログインの E2E は、プロバイダーの認可画面も差し替え、受け取った `state` を付けて `/auth/callback` へ戻します（Google のクライアント ID だけをビルドで設定します）。ほかの画面のテストは、ログイン済みの状態（`GET /auth/me` が成功する）から始めます。
- E2E のビルドは API の URL を E2E のオリジン（`http://127.0.0.1:3100/api`）にするため、`out/` を上書きします。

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
