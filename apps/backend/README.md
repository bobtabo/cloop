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
依存の向きは Presentation → Application → Domain、Infrastructure → Domain です。<br/>
外部への接続のインタフェースは Domain（`domain/{業務}/gateway/`）に置き、Infrastructure が実装します。ユーティリティ（詰め替えなど）と、ロガー・トランザクション・キャッシュなどの横断的なものは `support/` に置き、どの層からも使います。

```text
HTTP Request
    │
    ▼
Route → Controller
    │  URL・ミドルウェアの対応付け → 入力を DTO にし、値オブジェクトを応答（Response）にする
    ▼
UseCase（処理ごとのクラス）→ Service（業務ごとの共通の処理）
    │  DTO → Condition・Entity → Repository → Entity・コレクション → 値オブジェクト
    ▼
Domain
    │  エンティティ・検索条件・値オブジェクト・リポジトリのインタフェース
    ▼
Infrastructure
    │  Drizzle ORM のモデル・リポジトリの実装・Valkey・外部 API のクライアント
    ▼
MySQL / Valkey / S3 / Gemini API / 外部 API
```

### ドメイン一覧

要件定義で整理した業務をもとにした候補です。ドメイン境界は検討中です。

| ドメイン                 | 責務                                                                                                                                                                                                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **クローゼット管理**     | アイテムの登録・編集・論理削除・検索、AI 画像解析                                                                                                                                                                                                                  |
| **コーディネート提案**   | AI によるコーディネート提案・再提案                                                                                                                                                                                                                                |
| **着用履歴管理**         | 着用履歴・気象情報・着用時の評価の管理                                                                                                                                                                                                                             |
| **ユーザー管理**         | ソーシャルログイン、認証プロバイダー連携、利用設定、退会                                                                                                                                                                                                           |
| **ファッション情報連携** | 外部の商品情報の検索・紐付け・参照                                                                                                                                                                                                                                 |
| **管理サイト**           | サービス提供者のアカウントの認証・権限・利用承認、利用者の一覧・利用停止・強制ログアウト、メンテナンスの予約・開始・解除、お知らせの登録・更新・改定履歴、利用規約・プライバシーポリシーの版の下書き・公開（Admin API、`/api/admin/...`）、運用の通知（Slack App） |

## :file_folder: ディレクトリ構成

レイヤー → 業務（ドメイン）単位 → 技術要素の順で分けます（[#15](https://github.com/bobtabo/cloop/issues/15)）。業務ごとのディレクトリは、各機能の実装で足します。

```text
apps/backend/src/
├── app.ts                      # アプリの組み立て（共通のミドルウェア・ルート・エラーハンドラー）
├── bootstrap.ts                # 設定の読み込みと部品の組み立て（Lambda・Node.js の共通の入口）
├── lambda.ts                   # API Gateway → Lambda の入口
├── worker.ts                   # SQS → ジョブのワーカーの Lambda の入口
├── server.ts                   # ローカルで Lambda を介さずに動かす入口
├── errors/                     # エラーのクラス（全体で使う。1 クラス 1 ファイル。HTTP を知らない。#33）
├── presentation/
│   ├── http/                   # ハンドラーの共通の型（env.ts）・ログイン状態（login-session.ts・login-session-store.ts）とクッキー（session-cookie.ts）・管理サイトのログイン状態（admin-session*.ts）・Slack の操作の読み取り（slack-interaction-payload.ts）
│   ├── middleware/             # 共通のミドルウェア（下記）
│   ├── route/                  # ルート（URL・ミドルウェアの対応付け。item-route.ts・auth-route.ts・upload-route.ts・job-route.ts・health-route.ts など）
│   ├── controller/             # Controller（入力 → DTO → UseCase → Response。外部の API の呼び出しもここ。item-controller.ts・auth-controller.ts など）
│   ├── response/               # Response（値オブジェクト → API の形。item-response.ts・auth-response.ts など）
│   └── job/                    # SQS のジョブのイベントの受け取り（sqs-job-handler.ts。ジョブ・退会の後片付け・利用申請の通知・Slack からの承認に振り分け、失敗したメッセージだけを返す）
├── application/                # ユースケース（業務ごとのディレクトリに、処理ごとのクラス・業務ごとの Service・dto/）
│   ├── item/ user/             # アイテム・ユーザー（認証・利用設定・プロバイダー）
│   ├── admin-user/             # 管理サイトのユーザー管理（スマホアプリの利用者の一覧・詳細・利用停止・停止解除・強制ログアウト・操作の履歴。AdminUserService）
│   ├── admin/                  # 管理サイトのアカウント（ログイン・ログイン中のアカウント・一覧・利用承認・権限の変更・削除・再申請の許可・操作の履歴・最初の Administrator の登録）・利用申請の通知と Slack からの承認（ワーカー）・Slack の操作の受け付け（AdminService）
│   ├── announcement/           # お知らせの一覧・登録・詳細・更新・改定履歴（AnnouncementAdd など）・公開中のお知らせ（PublishedAnnouncementList など）・本文と公開期間の確認・版の記録（AnnouncementService）
│   ├── policy/                 # 利用規約・プライバシーポリシーの版の一覧・詳細・下書きの作成と更新・公開（PolicyVersionAdd など）・適用中の版（PublishedPolicyDetail）・版の番号と適用開始日の確認（PolicyService）
│   ├── maintenance/            # メンテナンスの一覧・開始と予約・解除・予約の取り消し（MaintenanceAdd など）・メンテナンス中かの確認（MaintenanceCurrentDetail）・期間の重なりの確認（MaintenanceService）
│   ├── image/                  # アップロードの受け付け（ImageUploadAdd・ContentImageUploadAdd）・画像の読み込みと保存（ImageService）・コンテンツの本文の画像の保存と公開（ContentImageService）
│   ├── item-analysis/          # 画像解析の登録（ItemAnalysisAdd）・ジョブの処理（ItemAnalysisRun）
│   ├── suggestion/             # 提案・再提案の登録（SuggestionAdd・SuggestionRegenerationAdd）・ジョブの処理（SuggestionRun・SuggestionRegenerationRun）・元の提案への復帰（SuggestionRevert）・提案結果の取得（SuggestionCurrentDetail）・入力の組み立てと提案結果の保持（SuggestionService）
│   ├── job/                    # ジョブの登録と問い合わせ（JobService・JobDetail）・ジョブの実行（JobRun。重複配信・再試行・失敗の扱い）・退会の後片付け（AccountCleanup・AccountCleanupService）
│   ├── product/                # 商品情報の検索・連携（ItemProductAdd）・連携の解除（ItemProductDelete）・検索の順番と紐付け（ProductService）
│   ├── wear-record/            # 着用履歴の登録・一覧・カレンダー・詳細・編集・評価・削除（WearRecordAdd など）・記録するアイテムと気象・応答の形（WearRecordService）
│   └── weather/                # 天気予報（WeatherForecastDetail）・予報のキャッシュと着用日の気象（WeatherService）
├── support/                    # 特定の実装技術に依存しない共通処理・横断的なインタフェース（クラスのカテゴリごと）
│   ├── mappers/                # レイヤー間の詰め替え（assign）・名前の変換（toSnakeCase など）
│   ├── enums/                  # 区分値の変換（enumOf・enumOrNull）
│   ├── cache/                  # キャッシュ・冪等キー・回数制限・ユーザーのキーの削除のインタフェース・キーの組み立て（keys.ts）・使えなくても止めないキャッシュ（optional-cache.ts）
│   ├── logging/                # ロガーのインタフェース・ログの文脈（log-context.ts）・エラーのログの項目（serialize-error.ts）
│   ├── errors/                 # エラーの基底クラス（AppError）と、エラーの種類・値の型（error-types.ts）
│   └── database/               # トランザクションのインタフェース
├── domain/                     # 外部への接続のインタフェースは各業務の gateway/
│   ├── admin/                  # 管理サイトのアカウント・操作の記録（entity/・condition/・valueobject/・repository/）・Google のログインの検証（gateway/）
│   ├── announcement/           # お知らせ・改定履歴（entity/・condition/・valueobject/・repository/）
│   ├── image/                  # 画像のキー（uploads/・items/・contents/・public/）・本文の画像の置き換え・保存先・署名・公開の URL・EXIF の除去・画素の処理（gateway/）
│   ├── item/                   # アイテム（entity/・condition/・valueobject/・repository/）
│   ├── item-analysis/          # AI 画像解析（応答の検証・切り出す範囲）・AI（gateway/）
│   ├── job/                    # ジョブの種類・状態・メッセージ（退会の後片付け・利用申請の通知・Slack からの承認を含む）・保持先とキュー（gateway/）
│   ├── notification/           # 運用の通知（利用申請・承認の結果の返信）のチャットと、チャットからのリクエストの署名の確認（gateway/）
│   ├── policy/                 # 利用規約・プライバシーポリシーの版（entity/・condition/・valueobject/・repository/）
│   ├── product/                # 外部サービスの商品（valueobject/）と商品検索（gateway/）
│   ├── suggestion/             # コーディネート提案（提案結果の形・AI の応答の検証・再提案の指定・AI に渡す情報）・AI（gateway/）
│   ├── user/                   # ユーザー・連携・利用設定・管理サイトからの操作の記録（entity/・condition/・valueobject/・repository/）・ソーシャルログインの検証と認可サーバー（gateway/）
│   ├── wear-record/            # 着用履歴・着用したアイテム（entity/・condition/・repository/）・一覧のカーソル・応答の形（valueobject/）
│   └── weather/                # 天気予報・着用日の気象（valueobject/）と気象の取得（gateway/）
└── infrastructure/             # 直下は技術的な責務、その下はサービス・実装技術で分ける
    ├── config/                 # 設定の読み込み（.env・Secrets Manager）・AWS のクライアントの共通の設定
    ├── gateway/                # 外部の API（サービスごと）
    │   ├── amazon/ google/ line/   # ソーシャルログインの検証（AmazonAuthVerifier など）
    │   ├── authorization/      # 認可サーバーのクライアント（AuthorizationServerClient）
    │   ├── gemini/             # Gemini API のクライアント・画像解析・コーディネート提案・用途ごとのプロンプト（prompts/）
    │   ├── open-meteo/         # 気象の取得（OpenMeteoWeatherProvider）
    │   ├── rakuten/ yahoo/     # 商品検索（RakutenProductSearcher・YahooProductSearcher）
    │   ├── slack/              # Slack App の通知（SlackChatNotifier。Block Kit のメッセージ）・署名の確認（SlackRequestVerifier）
    │   ├── common/             # 共通の呼び出し（external-fetch。タイムアウト・再試行・ログ）・呼び出しの間隔（ApiCallPacer）・応答の取り出し・ソーシャルログインの振り分け（SocialLoginVerifier）
    │   └── stub/               # キーが無いときの偽物（StubProductSearcher・StubItemImageAnalyzer・StubOutfitSuggester・StubChatNotifier）
    ├── image/                  # JPEG のメタデータ（EXIF など）の除去・向きの反映・縮小・切り出し
    ├── logging/                # 構造化ログの出力（JSON 1 行）
    ├── model/                  # Drizzle ORM のモデル（1 テーブル 1 ファイル。生成物）と列の型
    ├── persistence/            # DB 操作の共通処理（接続・トランザクション・楽観排他ロック・DB のエラーの判定・columnValues・conditionWhere）
    │   └── repository/         # リポジトリの実装（Drizzle ORM）
    ├── queue/
    │   └── sqs/                # SQS のクライアント・ジョブのキュー（SqsJobQueue。ジョブ・退会の後片付けの送信と、再試行の間隔）
    └── storage/
        ├── s3/                 # S3 のクライアント・画像の保存（S3ImageStorage）・署名付き URL（ローカル。公開の URL の代わりも）
        ├── cloudfront/         # CloudFront の署名付き URL・公開の URL（AWS）
        ├── valkey/             # Valkey のクライアント・キャッシュ・回数制限・冪等キー・ジョブの状態
        └── memory/             # メモリの回数制限・冪等キー（テスト・Valkey の無い環境）
```

データベース関連の配置は次のとおりです（[#22](https://github.com/bobtabo/cloop/issues/22)）。

```text
apps/backend/
├── drizzle.config.ts            # Drizzle Kit の設定
├── drizzle/                     # マイグレーション SQL（Drizzle Kit が生成。全環境の初期データを含む）
├── seeds/                       # 開発・検証用データの SQL（手動で投入）
├── scripts/
│   ├── dbml-to-drizzle.mjs      # DBML → Drizzle ORM のスキーマの変換スクリプト
│   ├── fixtures/sample.dbml     # 変換スクリプトの動作確認用サンプル
│   ├── migrate.ts               # マイグレーションの適用
│   ├── seed.ts                  # シードの投入
│   └── check-migrations.mjs     # マイグレーションの生成し忘れの確認
└── src/infrastructure/model/
    ├── {テーブル}.ts            # Drizzle ORM のモデル（1 テーブル 1 ファイル。生成物。手で修正しない）
    ├── index.ts                 # 全テーブルの再エクスポート（生成物）
    └── types.ts                 # スキーマが使う列の型（日本時間の日時）
```

データベース設計の正本は [`docs/database/`](../../docs/database/README.md) の DBML です。スキーマとマイグレーションは DBML から生成します。

## :gear: 共通の仕組み

### ミドルウェア

すべてのリクエストに付けるもの（`app.ts`）と、ルートごとに付けるものがあります。

| ミドルウェア             | 付け方                                                         | 内容                                                                                                                                                                                                                                                                                                                                                |
| ------------------------ | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `requestContext`         | すべて                                                         | リクエスト ID（API Gateway のリクエスト ID）を用意し、`X-Request-Id` ヘッダーで返す。ログに自動で付ける（[#49](https://github.com/bobtabo/cloop/issues/49)）                                                                                                                                                                                        |
| `accessLog`              | すべて                                                         | 1 リクエスト 1 件のアクセスログ（メソッド・ルート・ステータス・処理時間）                                                                                                                                                                                                                                                                           |
| `securityHeaders`        | すべて                                                         | `nosniff`・`X-Frame-Options`・CSP・HSTS・`Cache-Control: no-store`（[#29](https://github.com/bobtabo/cloop/issues/29)。公開中のコンテンツの API だけは、ハンドラーが決めた値を残す）                                                                                                                                                                |
| `sessionAuthenticator`   | 認証が要る API                                                 | ユーザー ID と JWT の組（スマホは `Authorization: Bearer` と `X-User-Id`、Web はクッキー）のログイン状態を Valkey で確かめ、ログイン中のユーザー ID を設定する。無い・期限切れは `401`、Valkey が使えなければ `503`。認可サーバーは呼ばない（[#26](https://github.com/bobtabo/cloop/issues/26)・[#28](https://github.com/bobtabo/cloop/issues/28)） |
| `activeUserGuard`        | 認証が要る API（ログアウト・ログイン中のユーザー・退会を除く） | `sessionAuthenticator` のあとに、利用者が利用停止中なら `403`（`account_suspended`）にする。利用停止・停止解除をすぐに反映するため、リクエストごとに DB から読む                                                                                                                                                                                    |
| `adminAuthenticator`     | Admin API                                                      | 管理者のクッキー（`cloop_admin_session`・`cloop_admin`）のログイン状態を Valkey で確かめる。利用者のログイン状態では通さない。状態を変えるリクエストは CSRF 対策（`X-Requested-With`・`Origin`）も確かめる。無い・期限切れは `401`                                                                                                                  |
| `corsPolicy`             | すべて                                                         | `WEB_ORIGINS` のオリジンだけを受け付け、クッキーの送信を許可する（[#29](https://github.com/bobtabo/cloop/issues/29)）                                                                                                                                                                                                                               |
| `maintenanceGuard`       | すべて                                                         | メンテナンス中は、利用者の API に `503`（`under_maintenance`）と、スマホアプリに出す文言・終了の予定の日時を返す。管理サイト・ヘルスチェック・公開中のコンテンツ（お知らせ・利用規約・プライバシーポリシー）の API は止めない。開始・解除をすぐに反映するため、リクエストごとに DB から読む                                                         |
| `validate(operationId)`  | ルートごと                                                     | OpenAPI のルール（`@cloop/api`）で形式を確かめ、整えた値を `c.get('input')` に置く（[#33](https://github.com/bobtabo/cloop/issues/33)）                                                                                                                                                                                                             |
| `rateLimit(store, rule)` | 費用のかかる API                                               | ユーザーごとの回数の制限。超えたら `429`。Valkey が使えなければ制限しない（[#29](https://github.com/bobtabo/cloop/issues/29)）                                                                                                                                                                                                                      |
| `idempotency(store)`     | アイテム・着用履歴の登録                                       | 同じ冪等キーには最初の結果を返す。処理中は `409`（`duplicated_request`）（[#33](https://github.com/bobtabo/cloop/issues/33)）                                                                                                                                                                                                                       |

ルートの書き方の例です。認証が要るルートは `authenticate`（中身は `sessionAuthenticator`。テストでは `AppDependencies.authenticate` で差し替える）を付け、`requireUserId(c)` でユーザー ID を取ります。認可サーバーの設定が無いとき（ローカル）は、ログインが `503` になります。

```ts
app.post(
  '/wear-records/store',
  authenticate,
  validate('createWearRecord'),
  idempotency(deps.idempotencyStore),
  async (c) => {
    const { body } = c.get('input');
    // usecase を呼ぶ
  },
);
```

### エラー

Domain・Application・Infrastructure は、`errors/` のエラーを投げます。HTTP のステータスとレスポンス（`{ "message": "<エラーの値>" }`）への変換は、共通のエラーハンドラーだけで行います（[#33](https://github.com/bobtabo/cloop/issues/33)）。<br/>
設定の読み込みの誤り（`ConfigError`）は、起動前に止めるための Infrastructure の中だけのエラーのため、`infrastructure/config/` に置きます。

| エラー                                                                     | HTTP                        | ログのレベル                  |
| -------------------------------------------------------------------------- | --------------------------- | ----------------------------- |
| `ValidationError`（`errors` 付き）・`BadRequestError`・`BusinessRuleError` | 400                         | info                          |
| `UnauthenticatedError`                                                     | 401                         | warn                          |
| `ForbiddenError`                                                           | 403                         | warn                          |
| `NotFoundError`                                                            | 404                         | info                          |
| `ConflictError`                                                            | 409                         | info                          |
| `RateLimitError`・`ExternalServiceError`（外部のレート制限）               | 429                         | warn                          |
| `ExternalServiceError`                                                     | 503                         | warn                          |
| そのほか（想定外のエラー）                                                 | 500（内部の情報は返さない） | error（スタックトレース付き） |

### ログ

JSON 1 行で標準出力に出します（[#49](https://github.com/bobtabo/cloop/issues/49)）。共通の項目は、日時・レベル・メッセージ・環境・リクエスト ID・ユーザー ID（ログイン中）・ジョブ ID（ジョブの中）です。<br/>
出力するレベルは `LOG_LEVEL` で切り替えます（既定はローカル・テストが `debug`、AWS の各環境が `info`）。<br/>
外部 API は `createExternalFetch` で呼び、呼び出し先・ステータス・処理時間・再試行の回数を出します。API キーなどの秘密情報のクエリパラメーターは伏せます。

### データベース

- 接続は `infrastructure/persistence/database.ts` の `createDatabase` で作ります。日時は日本時間で保存します（接続のタイムゾーンを `+09:00` にし、`datetime` の列は日本時間で変換する型を使います。[#20](https://github.com/bobtabo/cloop/issues/20)）
- AWS（RDS）は TLS で接続します（`DB_TLS`。AWS の各環境は既定で有効）
- 複数の更新を 1 つにまとめるときは、usecase で `TransactionRunner.run` を使います。リポジトリは `DrizzleTransactionRunner.executor()` でクエリの投げ先を取り、トランザクションの中なら同じトランザクションで動きます
- `version` を持つテーブルの更新は `updateWithVersion` を使います。`version` が古ければ 409（`version_conflict`）、行が無ければ 404 にします（[#31](https://github.com/bobtabo/cloop/issues/31)）
- 一意・外部キーの制約の違反は `isDuplicateEntry`・`isForeignKeyViolation` で見分けます

### 認証

- ログイン（`POST /auth/login`）は、クライアントが受け取った認可コード・PKCE の値・`nonce` をプロバイダーのトークンに交換し、ID トークン（Google）・検証 API（LINE）・プロフィール API（Amazon）で確かめます。プロバイダーのトークンは保存しません（[#25](https://github.com/bobtabo/cloop/issues/25)）
- アカウントはプロバイダーとユーザー識別子の組で探し、いなければ登録します（ユーザー・連携・利用設定の初期値）。メールアドレスでは紐付けません（[#27](https://github.com/bobtabo/cloop/issues/27)）
- ユーザーを特定したら、認可サーバーで JWT を発行・検証し（会員 ID には cloop のユーザー ID を渡す）、ユーザー ID と JWT の組をログイン状態として Valkey に保存します。認可サーバーを呼ぶのはログインのときだけです。外部の API（ソーシャルログイン・認可サーバー）は Controller が呼び、ユースケースは DB の処理だけをします（[#26](https://github.com/bobtabo/cloop/issues/26)）
- ログイン状態は、消えてもログインし直せば戻るデータのため、DB ではなくキャッシュに置きます。キーは `session:{ユーザー ID}:{JWT のハッシュ}` で、JWT そのものは保存しません。JWT の中身・有効期限は使いません。保持期間は 30 日で、使うたびに延ばします（毎回書き換えないよう、前に延ばしてから 1 日たったら。キーが残っているときだけ置き換え、ログアウトと重なっても作り直さない）。リフレッシュはありません（[#28](https://github.com/bobtabo/cloop/issues/28)）
- 認可サーバーは同じ会員に一定時間は同じ JWT を返すため、続けてログインした端末は同じログイン状態を使います（片方でログアウトすると、もう片方もログアウトされます）
- Web アプリには、JWT とユーザー ID を HttpOnly・Secure・SameSite=Strict のクッキー（`cloop_session`・`cloop_user`。`Path=/api`）で返し、本文には含めません。クッキーで送る GET 以外のリクエストは、`X-Requested-With` と Web アプリの `Origin` を確かめます（違えば `403`）。スマホアプリは本文で受け取り、`Authorization: Bearer` と `X-User-Id` で送ります（[#29](https://github.com/bobtabo/cloop/issues/29)）
- ログアウトは、そのログイン状態を消します。以降、同じ JWT では API を呼べません
- マイページの「ログイン中のプロバイダー」は、いまのログイン状態のプロバイダーです
- ログイン・ログイン中のユーザー（`GET /auth/me`）は、利用状態（`status`）も返します。利用停止中でもログインでき、アプリは利用停止中と表示します

### アカウント（利用設定・プロバイダー・退会）

- 利用設定（`GET /settings`・`PUT /settings/update`）は楽観排他ロックで保存します。活動地域は保存では必須です（初回登録の直後だけ未設定）
- プロバイダーの追加（`POST /providers/store`）は、追加するプロバイダーでの認証を再認証とみなします。ログイン中のアカウントに紐付き済みなら何もせず成功、別のアカウントに紐付いていれば `409`（`provider_linked_to_another_user`）、同じ種類があれば `409`（`provider_already_linked`）です（[#27](https://github.com/bobtabo/cloop/issues/27)）
- 解除（`DELETE /providers/{provider}/delete`）は、ユーザーの行をロックしてから件数を確かめ、最後の 1 つは `409`（`last_provider`）にします。ログイン中のプロバイダーも解除でき、ログイン状態は続きます（[#28](https://github.com/bobtabo/cloop/issues/28)）
- 退会（`DELETE /auth/me/delete`）は、ソーシャルログインで再認証し（このアカウントのプロバイダーでなければ `400`）、DB のユーザーを物理削除します。関連データは `ON DELETE CASCADE` で消えます（[#30](https://github.com/bobtabo/cloop/issues/30)）
  - 画像（S3 の `uploads/{ユーザー ID}/`・`items/{ユーザー ID}/`。過去のバージョンも含む）とキャッシュ（`USER_KEY_PURPOSES` のキー）は、後片付けのメッセージを SQS に送り、ワーカーが非同期で消します。完了は待ちません
  - メッセージは DB を消す前に送ります。送れなければ `503` で、何も消しません（消した後に送れないと、画像を消す手段がなくなるため）。ワーカーは、ユーザーが DB から消えるまで待ってから消します
  - 後片付けは成功するまで再試行し、`SQS_MAX_RECEIVE_COUNT` 回を超えたら、エラーのログ（`account_cleanup_failed`）を残してデッドレターキューに移します
- 退会したら、すべての端末のログイン状態をその場で消します。消せなかったとき（Valkey が使えない）は、エラーのログ（`login_sessions_not_ended`）を残し、後片付け（`USER_KEY_PURPOSES` の `session`）で消します

### 管理サイトのユーザー管理

スマホアプリの利用者（`users`）を、管理サイトから一覧・検索し、利用停止・強制ログアウトできます。どの API も、権限 `operator` 以上が使えます。利用者のクローゼット・着用履歴の内容は返しません。

- 一覧（`GET /admin/users`）は、登録の新しい順にページで返します。キーワードは、ユーザー ID（数字だけのとき）と、連携しているプロバイダーのメールアドレス（部分一致）で探します。キーワードで絞ったうえでの、利用状態ごとの件数も返します
- 詳細（`GET /admin/users/{id}`）は、連携・利用設定と、利用停止中なら最後の利用停止の記録（理由・日時・操作した人）を返します
- 利用停止（`POST /admin/users/{id}/suspension/store`）は、理由を必須にし、今のログイン状態をすぐに消します。利用者はまたログインできますが、ログアウト・ログイン中のユーザー・退会のほかの API は `403`（`account_suspended`）です。理由は利用者には返しません。利用停止中に重ねて停止すると `409`（`invalid_status`）です
- 停止解除（`DELETE /admin/users/{id}/suspension/delete`）は、利用停止中でなければ `409`（`invalid_status`）です
- 強制ログアウト（`DELETE /admin/users/{id}/sessions/delete`）は、すべての端末のログイン状態を消します。利用停止にはしません
- 利用停止・停止解除・強制ログアウトは、操作した人・日時とともに `user_operations` に記録し、操作の履歴（`GET /admin/users/{id}/operations`）で新しい順に返します。退会したら、利用者と一緒に消えます

### メンテナンス

管理サイトから、メンテナンスを予約・すぐに開始・解除できます。どの API も、権限 `administrator` だけが使えます。

- 開始・予約（`POST /admin/maintenances/store`）は、開始日時を省略するとすぐに開始し、入れるとその日時から始めます。終了の予定の日時を省略すると、解除するまで続けます。開始日時に過去の日時は入れられず、終了の予定の日時は開始日時より後にします（`400`）
- 期間がほかの終わっていないメンテナンスと重なると `409`（`maintenance_overlap`）です。終わっていないメンテナンスの行をロックしてから確かめるため、同時に登録しても重なりません
- 状態（開始前・メンテナンス中・終了・取り消し）は列に持たず、今の時刻と日時の列から決めます。予約の時刻になれば、ジョブを動かさなくても、そのまま開始・終了します
- 解除（`PATCH /admin/maintenances/{id}/finish`）はメンテナンス中のものだけ、取り消し（`PATCH /admin/maintenances/{id}/cancel`）は開始前のものだけに使えます（それ以外は `409`（`invalid_status`））。取り消したものも、一覧に残ります
- 一覧（`GET /admin/maintenances`）は、開始の新しい順にページで返し、いまメンテナンス中のものを `running` に返します

### お知らせ

管理サイトから、スマホアプリの利用者向けのお知らせを登録・更新できます。どの API も、権限 `operator` 以上が使えます。

- 本文は Tiptap の JSON の文書で、`announcements.body`（JSON の列）にそのまま持ちます。保存のときに、使える要素（見出し・段落・太字・斜体・下線・箇条書き・番号付きのリスト・https のリンク・画像）だけでできているかを `@cloop/api` の `validateRichText` で確かめ、それ以外は `400` にします。表示する側は、生の HTML を描かず、この JSON から描きます
- 登録（`POST /admin/announcements/store`）・更新（`PUT /admin/announcements/{id}/update`）は、`publish` が false なら下書き（公開期間を持たない）、true なら公開します。公開開始日時を省略すると、登録はすぐに公開し、更新は前の公開開始日時のままにします。過去の日時は、前と同じ値のときだけ受け付けます（`400`）
- 状態（下書き・公開予定・公開中・公開終了）は列に持たず、今の時刻と公開期間から決めます。公開開始日時が null なら下書きです
- 登録・更新のたびに版（`revision`）を 1 つ上げ、その版の内容を `announcement_revisions` に残します。改定履歴（`GET /admin/announcements/{id}/revisions`）は、版の新しい順に返します
- 更新は楽観排他ロックで、読んだあとにほかの人が更新していたら `409`（`version_conflict`）です
- 一覧（`GET /admin/announcements`）は、更新の新しい順にページで返し、状態で絞れます。状態ごとの件数も返します

### 利用規約・プライバシーポリシー

管理サイトから、利用規約（`terms`）・プライバシーポリシー（`privacy`）を版ごとに編集・公開できます。下書きの作成・更新は権限 `operator` 以上、公開は `administrator` だけが使えます。

- 版は `policy_versions` に 1 行ずつ持ち、番号は種類ごとに 1 から始まる連番です。本文は、お知らせと同じく Tiptap の JSON で、保存のときに `validateRichText` で確かめます
- 下書きの作成（`POST /admin/policies/{kind}/versions/store`）は、種類の版の行をロックしてから、番号を最後の版の次にします。下書きは種類ごとに 1 つだけで、あるときは `409`（`invalid_status`）です
- 下書きの更新（`PUT /admin/policies/{kind}/versions/{number}/update`）は楽観排他ロックで、公開した版は変えられません（`409`（`invalid_status`））
- 公開（`POST /admin/policies/{kind}/versions/{number}/publication/store`）は、適用開始日を決めます。適用開始日は今日（日本時間）以降で、公開済みの版の適用開始日より前にはできません（`400`）。適用開始日は、版の番号の順に並びます
- 状態（下書き・適用予定・適用中・過去の版）は列に持たず、今日と適用開始日から決めます。適用開始日が null なら下書き、今日以前で番号の最も大きい版が適用中です。適用開始日より前に、新しい版を見せることはしません

### 公開中のコンテンツ

スマホアプリは、公開中のお知らせと、適用中の利用規約・プライバシーポリシーを API から取得し、アプリを出し直さずに最新の内容を見られます。<br/>
どの API も、ログインしていなくても使え、メンテナンス中も止めません。

- お知らせの一覧（`GET /announcements`）は、いま公開中のものを公開開始の新しい順にページで返します（本文は含めない）。詳細（`GET /announcements/{id}`）は、公開中でない（下書き・公開予定・公開終了）ものを `404` にし、あることも知らせません
- 利用規約・プライバシーポリシー（`GET /policies/{kind}`）は、今日（日本時間）に適用中の版を返します。適用開始日より前の版は返さず、適用中の版が無ければ `404` です
- 誰が見ても同じ内容のため、`Cache-Control: public, max-age=60` で途中のキャッシュ（CDN・端末）に持たせます。公開期間・適用開始日の変わり目は、最大 60 秒遅れて反映されます。エラーの応答は、ほかの API と同じく `no-store` です

### 管理サイトの認証・利用承認

管理サイトはサービス提供者のためのもので、アカウント・認証・認可を利用者（スマホアプリ）とは分けます（[#230](https://github.com/bobtabo/cloop/issues/230)）。<br/>
本番では、管理サイトと Admin API を Client VPN・IP 制限で絞る想定です（本番へのデプロイは、開発の範囲の外です）。

- アカウントは、利用者（`users`）とは別の `staffs` に持ちます。権限（`role`）と利用状態（`status`）は別の列で、値は `@cloop/shared` の区分値（`StaffRole`・`StaffStatus`）です

| 権限            | できること                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------ |
| `guest`         | ホームの表示・ログアウトだけ（業務の API は `403`（`insufficient_role`））                       |
| `operator`      | 通常の運用業務                                                                                   |
| `administrator` | 運用業務と、アカウントの管理（利用申請の承認・拒否、権限の変更、削除、再申請の許可、操作の履歴） |

- ログイン（`POST /admin/auth/login`）は、管理サイト専用の Google のクライアント（`GOOGLE_ADMIN_CLIENT_ID`・`GOOGLE_ADMIN_CLIENT_SECRET`）で認可コードを交換し、ID トークンを確かめます。利用者のログインのクライアント（スマホを含む）の ID トークンは受け付けません
  - アカウントは Google の利用者 ID（`sub`）で見分けます。メールアドレスの事前登録は要りません
  - 初めてのアカウントは、権限 `guest`・利用状態 `pending`（利用申請中）で登録し、利用申請を Slack に通知します（非同期のジョブ。キューに送れなくてもログインは続けます）
  - Google が確かめたメールアドレス（`email_verified`）が無いアカウントは `400`（`invalid_authorization`）、拒否・削除されたアカウントは `403`（`account_not_active`）です
  - 再申請を許可した拒否のアカウントは、次のログインで権限 `guest`・利用状態 `pending` に戻し、初めてのときと同じく利用申請を Slack に通知します。再申請を許可する前に押された Slack のボタンの操作（返信できずに再配信されたもの）は、新しい申請には使いません
- 認可サーバーは使わず、JWT も発行しません。バックエンドがランダムなトークンを作り、アカウント ID と組にしてログイン状態として Valkey に保存し、HttpOnly のクッキー（Path=`/api/admin`）で返します。キーは `management-session:{アカウント ID}:{トークンのハッシュ}` で、利用者のログイン状態とは分けます（以前の `admins` のログイン状態のキーは、ID が別のアカウントを指すため使いません）
- 保持期間は 12 時間で、使うたびに延ばします（前に延ばしてから 1 時間たったら）
- 権限・利用状態は、リクエストごとに DB から読みます（承認・拒否をすぐに反映する）。ログイン中のアカウント（`GET /admin/auth/me`）は、名前（無ければメールアドレス）・アバターの URL・権限・利用状態を返し、拒否・削除されていたら `401` にしてログイン状態も消します
- 利用承認（`POST /admin/staffs/{id}/approvals/store`、Administrator だけ）は、承認すると `operator`・`active`、拒否すると `rejected` にし、操作した人・日時・操作・操作した場所を `staff_operations` に記録します。利用申請中でなければ `409`（`already_decided`）です（管理サイトと Slack で同時に押しても、先に決めた方だけを残す）
- アカウントの管理（Administrator だけ）は、どれも `staff_operations` に記録します。自分自身への操作は `409`（`self_operation`）です
  - 権限の変更（`PUT /admin/staffs/{id}/update`）は、利用中のアカウントだけです（それ以外は `409`（`invalid_status`））。変える前と後の権限も記録します
  - 削除（`DELETE /admin/staffs/{id}/delete`）は論理削除（`deleted_at`）で、一覧から除き、ログイン中でもすぐに使えなくします（退職したメンバーなど）
  - 最後の利用中の Administrator の権限を下げる・削除するときは `409`（`last_administrator`）です
  - 再申請の許可（`POST /admin/staffs/{id}/reapplication/store`）は、拒否したアカウントだけです（それ以外・許可済みは `409`（`invalid_status`））
  - 操作の履歴（`GET /admin/staff-operations`）は、操作の新しい順に、操作で絞ってページで返します（削除したアカウントの記録も含む）
- 最初の Administrator だけは、DB に接続できる人がコマンドで登録します（下の「セットアップ」）

### Slack 連携（運用の通知）

Slack App（Bot のトークン・Block Kit）で通知します。Slack の無料プランで使える範囲の機能だけを使います。<br/>
システムエラー・非同期ジョブの異常終了などの通知も、`ChatNotifier`（`domain/notification`）に足して使えるようにしています。

- 利用申請の通知は、ワーカーが `chat.postMessage` で `SLACK_APPROVAL_CHANNEL_ID` のチャンネルに、承認・拒否のボタン付きで送り、送ったメッセージのチャンネルと ID（`ts`）を `staffs` に保存します
- ボタンの操作は `POST /admin/slack/interactions` で受けます。管理サイトのログイン状態ではなく、Slack の署名（`SLACK_SIGNING_SECRET` の HMAC-SHA256。送った日時が 5 分より前なら受け付けない）で確かめ、すぐに `200` を返してワーカーに渡します（Slack は 3 秒以内の応答を求めるため）。本番でも、この受け口は IP 制限から外し、署名で守る想定です
- ワーカーは、押した人のメールアドレス（`users.info`）が、利用中の Administrator のものかを確かめてから承認・拒否し、通知のメッセージを結果に書き換えます。権限が無い・すでに決まっているときは、押した人にだけ知らせます
- 管理サイトで承認・拒否したとき、利用申請中のアカウントを削除したときは、ワーカーが `chat.update` で通知のメッセージを決まった内容（誰が・いつ）に書き換え、ボタンを消します。書き換えに失敗しても、承認・拒否・削除は取り消しません（残ったボタンを押しても、すでに決まっていることを知らせます）。再申請したときは、新しい申請として通知し直し、前の通知は書き換えません
- Slack App には、Bot のスコープ `chat:write`・`users:read`・`users:read.email` と、Interactivity の Request URL（`https://<API のドメイン>/api/admin/slack/interactions`）を設定します。<br/>
  Socket Mode は使いません（オンのままだと、Request URL を設定できません）。<br/>
  通知するチャンネルには、Bot を招待します（`/invite @アプリ名`）
- `SLACK_BOT_TOKEN`・`SLACK_SIGNING_SECRET`・`SLACK_APPROVAL_CHANNEL_ID` が無いとき（ローカル）は、通知を送らずにログ（`chat_notification_skipped`）に出し、Slack からの操作は `401` にします

#### Slack App の作り方

[Slack API](https://api.slack.com/apps) で、次の順に設定します。

1. 「Create New App」→「From scratch」で、アプリ名（例：`cloop`）とワークスペースを選んで作ります
2. 「OAuth & Permissions」の「Bot Token Scopes」に、`chat:write`・`users:read`・`users:read.email` を足します
3. 「Install to Workspace」でワークスペースにインストールし、「Bot User OAuth Token」（`xoxb-`）を `SLACK_BOT_TOKEN` に書きます
4. 「Basic Information」の「App Credentials」の「Signing Secret」を、`SLACK_SIGNING_SECRET` に書きます
5. 「Socket Mode」の「Enable Socket Mode」をオフにします（App-Level Token（`xapp-`）は使いません）
6. 「Interactivity & Shortcuts」の「Interactivity」をオンにし、Request URL に `https://<API のドメイン>/api/admin/slack/interactions` を入れて保存します。<br/>
   ローカルでは、ngrok で公開した LocalStack の URL（`https://<ngrok のドメイン>/restapis/cloop/local/_user_request_/api/admin/slack/interactions`）を入れます
7. 通知するチャンネル（プライベートでもよい）を作り、チャンネルで `/invite @アプリ名` を実行して Bot を招待します
8. チャンネルの詳細のいちばん下にあるチャンネル ID（`C` で始まる）を、`SLACK_APPROVAL_CHANNEL_ID` に書きます
9. `pnpm local deploy` で Lambda に反映し、`pnpm backend` を起動し直します

スコープを後から足したときは、「OAuth & Permissions」の「Reinstall to Workspace」でインストールし直します。

#### 利用承認を試す（デバッグのメニュー）

Google アカウントを用意せずに、Slack の利用承認（通知・承認・拒否）を何度も試せます。<br/>
管理サイトのデバッグのメニューでボタンを押すと、Google の認証結果をダミーにして、ログインと同じ処理で Guest（利用申請中）のアカウントを登録し、Slack に通知します。

- `ADMIN_DEBUG=true`（バックエンドの `.env`）と `NEXT_PUBLIC_ADMIN_DEBUG=true`（管理サイトの `.env.local`）のときだけ使えます。AWS の各環境で `ADMIN_DEBUG=true` にすると、起動で止めます
- API は `POST /admin/debug/staffs/store` で、Administrator だけが使えます（設定で有効にしていなければ `404`）
- ダミーのアカウントのメールアドレスは `debug-<8 文字>@example.com`、名前は `デバッグ <8 文字>` です

### キャッシュ（Valkey）

- 用途は、回数制限・冪等キー・ログイン状態・失われても戻せる一時的なデータです（[#23](https://github.com/bobtabo/cloop/issues/23)）。すべてのキーに保持期間を設けます
- キーは `用途:識別子`、ユーザーに紐づくものは `用途:ユーザー ID:...` にします（`support/cache/keys.ts` の `userKey`）。ユーザーに紐づく用途は `USER_KEY_PURPOSES` に足し、退会時に `deleteUserKeys` で消します
- Valkey が使えないときは、すぐに 503（`external_service`）にします。キャッシュなしで続けられる用途は `optionalCache` で包みます。回数制限・冪等キーは、使えなければ確かめずに続けます（warn のログを出す）。ログイン状態は確かめられないため、認証が要る API は 503 になります
- 接続は最初に使うときに張ります

### 画像（S3）

- アップロードは、`POST /uploads/store` で署名付き URL（POST）を発行し、クライアントが S3 の一時領域（`uploads/{ユーザー ID}/`）に直接送ります（[#24](https://github.com/bobtabo/cloop/issues/24)）。形式（JPEG）とサイズの上限（10MB）を条件に含め、有効期限は 5 分です
- 一時領域の画像は、S3 のライフサイクルで 1 日後に消えます
- 画像を使うときは `loadUploadedImage`（解析のジョブ）・`promoteUploadedImage`（登録の確定。保存領域 `items/{ユーザー ID}/` に保存する）を使います。どちらも EXIF（位置情報など）を除き、JPEG であることを確かめます。向きは表示が回転しないように残します
- 表示は、有効期限の短い署名付き URL（`ImageUrlSigner`）で行います。AWS は CloudFront、ローカルは S3 の署名付き URL です
- お知らせ・利用規約・プライバシーポリシーの本文の画像は、アイテムの画像とパスを分けます
  - アップロードは、`POST /admin/uploads/store`（権限 `operator` 以上）で、一時領域（`uploads/admin/`）に送ります。形式・上限・有効期限はアイテムの画像と同じです
  - 本文を保存するときに、一時領域の画像の EXIF を除いて JPEG であることを確かめ、非公開の保存領域（`contents/`）に移して、本文の `key` を書き換えます（画像が無ければ `400`（`image_not_found`））。保存に失敗したら、移した画像を消します。管理サイトの API は、30 分の署名付き URL を `src` に付けて返します
  - 一般に公開するのは、公開中のコンテンツだけです。公開中のコンテンツの API が返すときに、画像を公開の場所（`public/contents/`）に写し（写してあればそのまま）、`key` の代わりに公開の URL を `src` に入れます。写した後にもう一度お知らせを読み、その間に公開をやめていたら写した画像を消して `404` にします。下書き・公開予定のお知らせと、適用前の版は公開の API から返さないため、その画像は公開の場所に写りません
  - AWS は、CloudFront の `public/*` だけを署名なしで配信します（バケットは非公開のまま）。ローカルは CloudFront が無いため、S3 の署名付き URL（1 時間）で代わりにします
  - 公開中・公開終了のお知らせを下書き・公開予定に戻したとき、または本文から画像を外したときは、公開の場所に写した画像を消します。消すのに失敗したときは、もう一度保存すると消し直します。ほかの公開中・公開終了のお知らせや、公開した利用規約・プライバシーポリシーで使っている画像は残します
- アイテムから外した画像のファイルは消します。着用履歴から参照されている画像（記録した時点の代表画像）は残します。アイテムの論理削除では、画像のファイルを消しません

### アイテム（クローゼット）

- 一括登録（`POST /items/store`）は、1〜10 件のアイテム（各 1〜10 枚の画像）を 1 つのトランザクションで登録します。冪等キーが要ります。画像は先に保存領域に移し、登録に失敗したら移した画像を消します（[#32](https://github.com/bobtabo/cloop/issues/32)・[#33](https://github.com/bobtabo/cloop/issues/33)）
- 一覧（`GET /items`）は、キーワード（名前・ブランド・素材・メモの部分一致）・カテゴリー・お気に入りで絞り込み、登録日時・名前・最終着用日で並び替えます。続きはカーソル（前のページの最後の行の並び替えの値と ID。キーセット方式）で読みます。並び替えの条件の違うカーソルは `400` です
- 未着用のアイテムは、最終着用日の昇順で先、降順で後に並びます。最終着用日・着用回数は着用履歴から集計します
- 編集（`PUT /items/{id}/update`）は楽観排他ロックで、画像は既存の画像の ID と新しい画像のキーを並び順のとおりに受け取ります。お気に入りは `version` を確かめも上げもしません。削除は論理削除です
- ほかのユーザーの・論理削除済みのアイテムは `404` にします（[#29](https://github.com/bobtabo/cloop/issues/29)）

### 着用履歴

- 登録（`POST /wear-records/store`）は、着用情報（着用日・活動地域・着用シーン）・着用したアイテム（1〜30 件）・評価を 1 つのトランザクションで登録します。冪等キーが要ります（再送の応答は、署名付き URL をいまの値で作り直します）（[#3](https://github.com/bobtabo/cloop/issues/3)・[#32](https://github.com/bobtabo/cloop/issues/32)・[#33](https://github.com/bobtabo/cloop/issues/33)）
- 着用日は今日以前に限ります（今日より後は `date_out_of_range`）。着用したアイテムは本人の保有中のアイテムに限ります（それ以外は `invalid_item`）
- 着用したアイテムは、記録した時点のアイテム名・カテゴリー・代表画像のキーを `wear_record_items` に残します。新しく足すアイテムの代表画像は、登録・編集のトランザクションの最初にアイテムの行を共有ロックしてから読みます（アイテムの編集で外された画像を記録しないように、編集と順番に進めます）。編集で残すアイテムは、記録した時点の値をそのまま使います。アイテムを編集・論理削除しても履歴は変わらず、応答の `is_deleted` で論理削除済みかを返します
- 気象の観測値は、登録時にトランザクションの外で取得します。取得できなくても登録し、観測値は `null` にします
- 一覧（`GET /wear-records`）は、着用日の範囲・着用シーン・着用したアイテム（いずれか）で絞り込み、着用日の順（同じ日は ID の順）に並べます。続きはカーソル（前のページの最後の行の着用日と ID。キーセット方式）で読みます
- カレンダー（`GET /wear-records/calendar`）は、指定した月の着用履歴を日ごと（日付の昇順、同じ日は登録順）にまとめて返します。着用履歴のない日は返しません
- 編集（`PUT /wear-records/{id}/update`）は楽観排他ロックです。着用日・活動地域を変えたときだけ、気象を取得し直します。記録済みのアイテムは論理削除されていても残せ、記録した時点の値のままにします。新しく足すアイテムは保有中に限ります
- 評価（`PUT /wear-records/{id}/evaluation/update`）は、体感・満足度・メモを楽観排他ロックで保存します
- 削除（`DELETE /wear-records/{id}/delete`）は物理削除です（着用したアイテムも消えます）。アイテムから外した画像は着用履歴から参照されている間は残しているため、着用履歴の削除・編集でアイテムからも着用履歴からも参照されなくなった画像を保存先から消します
- ほかのユーザーの着用履歴は `404` にします

### 気象（Open-Meteo）

- 気象は Open-Meteo から取得します。API キーは要りません（非商用の無料枠。[#35](https://github.com/bobtabo/cloop/issues/35)）。活動地域は、都道府県庁の所在地の緯度・経度（`@cloop/shared` の `Region`）で問い合わせます
- 天候（晴れ・くもり・雨・雪）は、WMO の天気コードから対応付けます。気温・降水量・降水確率・湿度・風速は日の値をそのまま使います（日本時間・風速は m/s）
- 天気予報（`GET /weather/forecast`）は、今日・明日だけを返します。活動地域を省略すると利用設定の活動地域を使います（どちらもなければ `region_not_set`）。地域・日付をキーに、全ユーザーで共有して 1 時間キャッシュします（`weather-forecast:{地域}:{日付}`。Valkey が使えなければキャッシュなしで続けます）。取得できないときは `503` です
- 着用日の気象（`WeatherService.observe`）は、予報モデルの解析値（Historical Forecast API）を使い、その期間より前の日付は再解析値（Historical Weather API）で取り直します。取得できなかったときは `null` を返し、着用履歴の保存は続けます
- 出典（Open-Meteo）は画面に表示します（CC BY 4.0）

### 商品情報連携（楽天市場・Yahoo!ショッピング）

- `POST /items/{id}/product/store` は、アイテムのブランド・アイテム名・カテゴリーの表示名をつなげたキーワードで、楽天市場 → Yahoo!ショッピングの順に検索します。最初に見つかったサービスの 1 件目を紐付け（`item_products`。取得し直すと上書き）、アイテム名とブランドを上書きします。ブランドは構造化された項目で取れたときだけ上書きします（楽天市場はブランドを持たないため、アイテム名だけ）（[#35](https://github.com/bobtabo/cloop/issues/35)）
- 外部 API はトランザクションの外で呼びます。該当がなければ `404`（`product_not_found`）、タイムアウト・`5xx`・応答の形の違いは `503`、呼び出しの制限の超過は `429` で、どれもアイテムを変更しません。アイテムの変更は楽観排他ロックです
- `DELETE /items/{id}/product/delete` は紐付けを消します（上書きしたアイテム名・ブランドは元に戻しません）。紐付けていなければ `404` です
- どちらのサービスも、アプリ ID ごとに 1 秒に 1 回程度の制限があります。Valkey でアプリ ID ごとに間隔を管理し（再試行の呼び出しも数えます）、1 秒の枠にほかの呼び出しがあれば 1 回だけ待ちます。それでも空かなければ `429` にします。Valkey が使えなければ管理せずに呼びます
- 1 回の呼び出しのタイムアウトは `PRODUCT_SEARCH_TIMEOUT_MS`（既定 6 秒・再試行 1 回）で、2 つのサービスの呼び出しが API Gateway の 29 秒に収まるようにしています
- 楽天市場は `openapi.rakuten.co.jp` の商品検索 API（version 2026-07-01）を使い、アクセスキーは `accessKey` ヘッダー、アプリの登録で許可した Web サイトは `Origin` ヘッダーで送ります。Yahoo!ショッピングは商品検索 API（v3）を使い、Client ID は `User-Agent` ヘッダー（`Yahoo AppID: …`）で送ります。キーは URL に載せません（楽天市場のアプリ ID はクエリに載るため、ログでは伏せます）
- 検索の結果はキャッシュしません。商品の画像は保存も表示もしません
- キーの無いサービス（ローカル・テスト）は、外部に送らない偽物（スタブ）で検索します。キーワードに「該当なし」を含むと、該当なしになります

### 非同期ジョブ（SQS）

- `JobService.enqueue` でジョブを Valkey に登録し（保持期間 24 時間）、SQS に送ります。クライアントは `GET /jobs/{job_id}` で状態を問い合わせます（[#13](https://github.com/bobtabo/cloop/issues/13)）
- ワーカー（`worker.ts`）は、ジョブの種類ごとの処理（`JobHandlers`。画像解析・提案・再提案）を `JobRun` で動かします。同じキューで、状態を持たないメッセージ（退会の後片付けの `kind: account_cleanup`、管理サイトの利用申請の通知の `approval_request`・Slack からの承認の `approval_interaction`）も受け取ります
- 終わったジョブ・ほかで実行中のジョブは、もう一度届いても実行しません（SQS の重複配信）。ワーカーは期限付きの実行する権利（`job:{ユーザー ID}:{ジョブ ID}:lock`）を取ってから動かし、完了・失敗の書き込みは権利を持っているときだけ行います
- 一時的な失敗（`ExternalServiceError`）は、間隔を延ばしながら `SQS_MAX_RECEIVE_COUNT` 回まで再試行し、超えたらジョブを失敗にしてデッドレターキューに移します。それ以外の失敗は、再試行せずにジョブを失敗にします
- ログには、登録した API のリクエスト ID・ユーザー ID・ジョブ ID が付きます（[#49](https://github.com/bobtabo/cloop/issues/49)）

### AI（Gemini API）

- AI の呼び出しは用途ごとのインタフェース（画像解析は `domain/item-analysis/gateway/item-image-analyzer.ts`、コーディネート提案は `domain/suggestion/gateway/outfit-suggester.ts`）にし、Gemini 固有の型を Application 層に出しません（[#35](https://github.com/bobtabo/cloop/issues/35)）
- Gemini API は `generateContent` を構造化出力（JSON Schema を指定した JSON）で呼びます。モデル名は `GEMINI_MODEL` で決め、コードには書きません
- AI の応答はそのまま使わず、形・区分値・必須・画像の番号・矩形の範囲を確かめます。違反・読めない JSON・通信の失敗・レート制限・タイムアウトは一時的な失敗として、SQS の再配信で再試行します。API キー・モデル名の誤りと安全性による拒否は、再試行せずにジョブを失敗にします
- プロンプトは用途ごとのファイル（`infrastructure/gateway/gemini/prompts/`）に置き、版を付けます。変えたら版を上げます。呼び出しのログ（`ai_call`）に、用途・版・モデル・トークン数を出します（画像・プロンプト・応答の中身・API キーは出しません）
- `GEMINI_API_KEY` が無いとき（ローカル・テスト）は、外部に送らない偽物（スタブ）を使います。画像解析は、画像ごとに中央のアイテムを 1 つ検出したことにします。コーディネート提案は、カテゴリーごとに 1 つずつ選んだ案を 1 つと、カテゴリーごとの候補を返します（避けたいアイテム・変えるアイテムは使わず、残すアイテムは含めます）

### AI 画像解析

1. `POST /item-analyses/store` に、アップロードした画像のキー（本人の一時領域。1〜10 枚）を渡すと、ジョブを登録して `202` を返します。回数はユーザーごとに 1 時間あたり 20 回までです
2. ジョブは、画像の EXIF を除き、向きを画素に反映します。AI には長辺 1536 画素に縮めた画像をまとめて 1 回で送り、服の検出・同じ服のまとめ・属性の判定をさせます
3. 服が写っている場所ごとに、元の大きさの画像から余白（矩形の幅・高さの 5%）を足して切り出し、一時領域に保存します。代表（いちばんよく写っている場所）が先頭です。検出 0 件は空の結果で完了します
4. `GET /jobs/{job_id}` の結果には、切り出した画像のキーと、表示用の署名付き URL（有効期限 1 時間。問い合わせのたびに作る）を入れます。登録を確定したら、キーを保存領域に移します（`promoteUploadedImage`）

### AI コーディネート提案

1. `POST /suggestions/store` に条件（着用予定日・活動地域・着用シーン・着たいアイテム・避けたいアイテム）を渡すと、条件を確かめてジョブを登録し、`202` を返します。着用予定日は今日・明日だけです。活動地域を省略すると利用設定の値を使います。着たいアイテムと避けたいアイテムの重なりは `conflicting_items`、本人の保有中でないアイテムは `invalid_item` です
2. ジョブは、保有中の全アイテム（属性だけ。画像・購入の情報・メモは渡さない）・天気予報・利用設定（体感の傾向・ライフスタイル）・着用履歴（新しい順に 60 件まで）・条件を、JSON にして 1 回で AI に送ります。季節・気温による事前の絞り込みはしません（[#2](https://github.com/bobtabo/cloop/issues/2)・[#35](https://github.com/bobtabo/cloop/issues/35)）
3. 応答は、全身のコーディネートの案（最大 3 案。それぞれに提案理由）と、カテゴリーごとの候補（最大 5 件）です。存在しない・論理削除済み・避けたいアイテムを含む案は除き、候補からも除きます。案が 1 つも残らなければ、再試行して生成し直します。保有中のアイテムがないとき・着用予定日が過ぎたときは、再試行せずに失敗にします
4. 提案結果は、ユーザーごとに初回と直前の 1 組を Valkey に 2 日間保持します（`suggestion:{ユーザー ID}:set`。退会時に消します。[#23](https://github.com/bobtabo/cloop/issues/23)）。新しい提案で 1 組ごと置き換えます
5. 再提案（`POST /suggestion-regenerations/store`）は、元の条件・天気予報・直前の提案結果と指定を AI に渡し、直前の提案結果だけを更新します。登録した後に新しい提案に置き換わっていたとき（提案結果に持たせた、作った提案のジョブ ID で照合）と、AI の呼び出しの間に、ほかの提案・復帰で提案結果が変わっていたときは、上書きせずに失敗にします（読んだときと同じ値のときだけ置き換える `compareAndReplace`）。指定は、全体（`all`）・案のアイテムを変える（`change_items`）・残す（`keep_items`）・カテゴリーの候補の出し直し（`category`。ほかは直前のまま）です。提案結果がなければ `404`、対象の案・アイテムが直前の提案結果になければ `invalid_regeneration_target` です。案の番号は、表示と同じく、いまのアイテムで確かめた後の番号です
6. 元の提案への復帰（`PATCH /suggestions/revert`）は、AI を呼ばずに直前の提案結果を初回の提案結果に戻します（戻す間にほかの提案結果に変わっていたら、読み直して戻します）
7. 提案結果（`GET /suggestions/current`）は、いまのアイテムで確かめ（削除されたアイテムを含む案を除き、名前・カテゴリー・代表画像はいまの値にします）、代表画像の署名付き URL（有効期限 1 時間）を付けて返します。`GET /jobs/{job_id}` の結果も同じ形です
8. 提案・再提案の回数は、合わせてユーザーごとに 1 時間あたり 30 回までです。ログ（`suggestion_generated`）に、アイテム数・着用履歴の件数・入力の文字数・AI の処理時間・案と候補の数を出します（渡す量の上限を実測して決めるため）

### 設定

環境変数から読みます（`infrastructure/config`）。足りない値・誤った値は、起動時にまとめて知らせます。<br/>
AWS では `SECRETS_ID` を指定すると、Secrets Manager の秘密情報（「環境変数の名前 → 値」の JSON）を環境変数に重ねます。ローカルは `.env` だけを使います。

## :package: 主要パッケージ

| パッケージ                                                                          | 用途                                                                                                    |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `hono`                                                                              | HTTP フレームワーク                                                                                     |
| `@hono/aws-lambda`                                                                  | AWS Lambda のアダプター（Hono 5 から別パッケージ）                                                      |
| `@hono/node-server`                                                                 | ローカルで Lambda を介さずに動かすためのサーバー                                                        |
| `@cloop/api`                                                                        | API の型・入力の検証（OpenAPI から生成）                                                                |
| `@aws-sdk/client-secrets-manager`                                                   | 秘密情報の読み込み（AWS だけ。Lambda の実行環境の SDK を使うため、ビルドにはまとめない）                |
| `@aws-sdk/client-s3`・`@aws-sdk/s3-presigned-post`・`@aws-sdk/s3-request-presigner` | 画像の保存・アップロード用の署名付き URL（POST）・表示用の署名付き URL（ローカル）                      |
| `@aws-sdk/cloudfront-signer`                                                        | 画像の表示用の CloudFront の署名付き URL（AWS）                                                         |
| `@aws-sdk/client-sqs`                                                               | ジョブのキュー                                                                                          |
| `jose`                                                                              | ソーシャルログインの ID トークン（Google）の署名・発行者・`aud`・有効期限の検証                         |
| `jpeg-js`                                                                           | JPEG のデコード・エンコード（向きの反映・縮小・切り出し。ネイティブのライブラリに頼らず Lambda で動く） |
| `esbuild`                                                                           | Lambda 用のビルド                                                                                       |
| `drizzle-orm`                                                                       | ORM                                                                                                     |
| `drizzle-kit`                                                                       | マイグレーションの生成・適用                                                                            |
| `@dbml/core`                                                                        | DBML の解析（Drizzle ORM のスキーマの生成）                                                             |
| `mysql2`                                                                            | MySQL のドライバー                                                                                      |
| `ioredis`                                                                           | Valkey（Redis 互換）のクライアント                                                                      |
| `vitest`                                                                            | テスト                                                                                                  |

Gemini API は SDK を使わず、REST の API を外部 API の共通の呼び出し（`infrastructure/gateway/common/external-fetch.ts`）で呼び、`GeminiClient` が組み立てます。

## :rocket: セットアップ

### 1. 依存パッケージのインストール

Node.js はリポジトリのルートの `.nvmrc`（24 系）に合わせます。リポジトリのルートで実行します。

```bash
pnpm install
```

### 2. 環境変数の設定

`.env.example` を `.env` にコピーします（`pnpm local env` でも作られます）。`.env` はコミットしません。<br/>
`.env` の値は、ホストで動かすとき（`pnpm backend`）、DB のスクリプト、結合テストで使います。単体テストは `.env` を読みません。LocalStack の Lambda には、Terraform がコンテナから見た値に置き換えて渡します。

```bash
cp apps/backend/.env.example apps/backend/.env
```

認可サーバーの URL（`AUTH_SERVER_URL`）は、`pnpm local:auth` で書き込みます（[`infra/docker/`](../../infra/docker/README.md) を参照）。<br/>
ログインを試すときは、認可サーバーに cloop をクライアントとして登録し、`AUTH_CLIENT_IDENTIFIER`・`AUTH_CLIENT_TOKEN` を書きます。ソーシャルログインのプロバイダーの値（`GOOGLE_*`・`LINE_*`・`AMAZON_*`）は、[#152](https://github.com/bobtabo/cloop/issues/152) の手順で登録して書きます。登録の無いプロバイダーのログインは `400`（`invalid_authorization`）になります。<br/>
Gemini API を使うときは、`GEMINI_API_KEY` と `GEMINI_MODEL` を書きます。書かなければ、画像解析は偽物（スタブ）で動きます。LocalStack の Lambda には `pnpm local deploy` で渡します。<br/>
無料の枠では、送ったデータ（画像など）が Google のサービスの改善に使われます。送ってよい画像（自分の服の写真など）だけを使ってください。<br/>
商品検索を使うときは、楽天市場（`RAKUTEN_APPLICATION_ID`・`RAKUTEN_ACCESS_KEY`・`RAKUTEN_ORIGIN`）と Yahoo!ショッピング（`YAHOO_CLIENT_ID`）の値を書きます。書かないサービスは偽物（スタブ）で動きます。LocalStack の Lambda には `pnpm local deploy` で渡します。

### 3. データベースの準備

MySQL を起動してから（[`infra/docker/`](../../infra/docker/README.md)）、マイグレーションを適用します。開発用のデータが要るときは、シードも投入します。

```bash
pnpm --filter @cloop/backend db:migrate
pnpm --filter @cloop/backend db:seed
```

管理サイトは、初めてログインしたアカウントを利用申請中（`guest`）で登録します。最初の Administrator は、管理サイトに 1 回ログインしてから、次のコマンドで登録します（利用中の Administrator がいるときは動きません。2 人目からは、管理サイト・Slack で利用承認します）。

```bash
pnpm --filter @cloop/backend admin:bootstrap --email <管理サイトにログインした Google のメールアドレス>
```

### 4. 起動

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

| スクリプト     | 内容                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| `build:lambda` | Lambda 用に `dist/lambda/index.mjs`（API）・`dist/worker/index.mjs`（ワーカー）へまとめる（esbuild） |
| `dev:lambda`   | `build:lambda` をソースの変更ごとに繰り返す                                                          |

### 5. テスト・型チェック

テストは `tests/` に、`src/` と同じ構成で置きます。テスト専用の偽物・ヘルパーは `tests/helpers/`、結合テストの準備は `tests/integration/` です。

結合テスト（`*.integration.test.ts`）は MySQL・Valkey を使います。認可サーバーの結合テストは、`.env` に `AUTH_SERVER_URL`・`AUTH_CLIENT_IDENTIFIER`・`AUTH_CLIENT_TOKEN` があるときだけ動きます（無ければスキップ）。`.env` の接続先のうち、DB をテスト用の `cloop_test` に、Valkey を論理 DB の 15 に替えて動きます。テスト用の DB は、テストの前に空にして全マイグレーションを適用し直します。

```bash
pnpm --filter @cloop/backend test               # 単体テスト
pnpm --filter @cloop/backend test:integration   # 結合テスト
pnpm --filter @cloop/backend typecheck
```

## :card_file_box: データベースの変更

DBML（[`docs/database/schema.dbml`](../../docs/database/schema.dbml)）を直してから、スキーマとマイグレーションを生成します（[#22](https://github.com/bobtabo/cloop/issues/22)）。

```bash
pnpm --filter @cloop/backend db:generate --name add_item_season   # スキーマの生成 → マイグレーションの生成
pnpm --filter @cloop/backend db:migrate                           # ローカルの DB に適用
```

| スクリプト    | 内容                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------ |
| `db:schema`   | DBML から `src/infrastructure/model/` のモデル（1 テーブル 1 ファイル）を生成する（`generate` も同じ） |
| `db:generate` | `db:schema` の後に、スキーマとの差分からマイグレーションを生成する（`--name` で名前を付ける）          |
| `db:check`    | マイグレーション同士の矛盾と、生成し忘れを確かめる（CI でも確かめる）                                  |
| `db:migrate`  | マイグレーションを適用する（適用済みのものは `__drizzle_migrations` に記録される）                     |
| `db:seed`     | `seeds/` の SQL を投入する（本番では動かさない）                                                       |

- 適用済みのマイグレーションは直さず、新しいマイグレーションで変更します
- `drizzle-kit push` は使いません（マイグレーションを残さずに DB を変えるため）
- 全環境に必要な初期データは、`drizzle-kit generate --custom --name <名前>` で空のマイグレーションを作って書きます

## :whale: Docker

バックエンドはコンテナでは動かさず、LocalStack の Lambda として動かします。MySQL・Valkey・LocalStack の起動は [`infra/docker/`](../../infra/docker/README.md) を参照してください。
