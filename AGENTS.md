# AGENTS.md

cloop の実装の決まりです。AI の実装（Claude Code・Devin・Codex）と AI のレビュー（cubic・Codex）は、この決まりに従います。<br/>
決まりの本文はこのファイルだけに書きます（Skills・`cubic.yaml`・`CLAUDE.md` は、このファイルを参照します）。

- ブランチ・Issue・PR の進め方は、`.claude/skills/`（Claude Code）・`.devin/skills/`（Devin）の Skills に従います
- 機能・構成の説明は、各ディレクトリの `README.md` を参照します

## 全体（バックエンド・Web・スマホ・共通パッケージ）

### ファイルの分け方

1. **1 ファイル 1 クラス**にし、ファイル名は定義するクラス・インタフェースの名前にします
   - バックエンド・共通パッケージはケバブケース（例：`not-found-error.ts` の `NotFoundError`、`open-meteo-weather-provider.ts` の `OpenMeteoWeatherProvider`）
   - Web・スマホの React のコンポーネントはコンポーネント名（例：`HistoryScreen.tsx`）、フックはフック名（例：`useWearHistory.ts`）
   - 小さく関連するクラス（エラーなど）も分けます。例外は、テストの偽物の詰め合わせ（`tests/helpers/fakes.ts`・`tests/helpers/*-fakes.ts`）だけです
2. **関連する型定義は、1 つのファイルにまとめてよい**です。ファイル名は責務が分かる名前にします（例：着用履歴の型をまとめた `wear-record.ts`）
3. **`index.ts` はエクスポート専用**にします。実装・型定義は書かず、ほかのファイルを再エクスポートするだけにします
4. **関連するコードは、層をまたいで同じ名前で分かるようにします**（例：SQS の送受信は、すべての層で `job` の名前の下に置く：`domain/job`・`application/job`・`infrastructure/job`・`presentation/job`）
5. 自動生成のファイル（`packages/api/src/generated`・`apps/backend/src/infrastructure/model`）と、ルーティングの画面のファイル（Expo Router の `apps/mobile/src/app/**`、Next.js の `apps/frontend/src/app/**` の `page.tsx`・`layout.tsx` など。ファイル名が画面のパス・役割を表す）は、1〜3 の対象外です

### テストの置き場所

- テストのコードは、`src/` と同じ階層の `tests/` に置き、`src/` と同じディレクトリ構成にします。`src/` には実装のコードだけを置きます
- テスト専用の偽物・ヘルパー・セットアップも `tests/` に置きます（バックエンドの `tests/helpers/`・`tests/integration/`、Web・スマホの `tests/setup.ts`）
- 開発用のスクリプトのテストは `tests/scripts/`、E2E テストは `apps/frontend/e2e/` に置きます

### コメントの書き方

TypeScript のファイルは、すべて TSDoc で書きます（`packages/api/src/generated` は除きます）。

- **ファイルコメント**：ファイルの先頭に、次のブロックコメントを置きます

  ```ts
  /**
   * This is a program developed by BobTabo.
   *
   * Copyright (c) 2026 BobTabo. All Rights Reserved.
   */
  ```

- **クラス・インタフェース**：「○○クラスです。」「○○インターフェースです。」と書き、`@author` を付けます（値は既存のファイルと同じ）
- **メソッド・関数・コンポーネント**：「○○します。」「○○を返します。」と書き、引数は `@param 名前 - 説明`、戻り値は `@returns`、投げる例外は `@throws` に書きます。ファイルから公開する関数・コンポーネントには `@author` を付けます（クラスや、クラスと同じ役割のオブジェクトのメソッドには付けません。`@author` はクラス・オブジェクトの側に付けます）。コンストラクターは「コンストラクタです。」と書きます
- **インタフェース・親クラスのメソッドの実装**：説明を繰り返さず、`{@inheritDoc UserRepository.findById}` で元の説明を引き継ぎます
- **1 行 1 文**：TSDoc は、句点（。）で必ず改行します（1 行で書く `/** */` も含め、1 行に複数の文をつなげません）。1 行の中で区切りたいときは、括弧の中も含めて読点（、）を使います（`` ` `` の中のコードは除きます）。リストの項目・タグの説明の続きの文も、改行して書きます
- **空行**：説明の文と文、段落と段落の間、タグとタグの間には空行を入れません。空行は、説明と最初のタグ（`@param` など）の間の 1 行だけです（ファイルコメントは上の形のまま）。リストの後に説明を続けるときは、その文をリストの前に書きます
- **句点（。）**：ファイル・クラス・メソッドのヘッダーコメント（ブロックコメント `/** */`）は、文末に句点を付けて構いません。行コメント（`//`）は、句点を使いません（文末に付けず、1 行の中の区切りは読点（、）にします）
- **使うタグ**は `@param`・`@returns`・`@throws`・`@author`・`{@inheritDoc}` だけです（JavaScript のファイルの型注釈の `@type` は除きます）。`@see`・`{@link}` などの参照のタグは書きません（ほかのコードに触れるときは、名前を `` ` `` で囲んで書きます）
- テストのファイルは、ファイルコメントだけを書きます
- 句点・1 行 1 文・空行・参照のタグは、ESLint の独自ルール（`eslint/comment-rules.mjs`）で確かめます

### 大きさの上限

- **1 メソッド・関数は 100 ステップまで、1 クラス（1 ファイル）は 1000 ステップまで**にします。超えたら設計が悪いと考え、責務ごとに分けます（ステップは、空行とコメントを除いた行数）
  - React のフック・コンポーネントは、中に書いた関数も含めて 1 つの関数として数えます。超えたら、フックを処理のまとまりごとに分ける・画面を部品のコンポーネントに分けるなどで小さくします
  - テストのコードと自動生成のファイルは対象外です
- ESLint（`max-lines-per-function`・`max-lines`）で確かめます

### ドキュメント

- 実装で振る舞い・構成が変わったら、影響する `README.md` を同じ PR で直します
- API 仕様（`docs/api-spec/openapi.yml`）と、そこから作る説明には、Issue の番号・設計の経緯を書きません（利用者向けの説明だけにします）

## バックエンド（`apps/backend`）

構成の説明は `apps/backend/README.md` を参照します。

1. **1 テーブル = 1 モデル・1 エンティティ・1 リポジトリ・1 コンディション**
   - リポジトリの検索・削除は、**コンディションを 1 つ受け取ります**。項目をバラバラの引数にしません
   - コンディションはエンティティと同じ項目を持ち、リポジトリは指定した項目（null 以外）すべてで絞ります。テーブルの列にない条件（キーワード・並び替えなど）も持てます
   - メソッド名は処理の目的にし、条件の項目を名前に入れません（`findById`・`findByCondition` など）
   - リポジトリが書き込むのは、自分のテーブルだけです
2. **UseCase は処理ごとのクラス**（`application/{業務}/`、`execute(dto)` を 1 つ持つ。トランザクションは UseCase が囲む）、**業務ごとの共通の処理は Service**（業務に 1 つ。リポジトリを使うのは Service）
3. **Presentation は Route・Controller・Response** に分けます。Route は URL・ミドルウェアと Controller の対応付けだけ、Controller は入力を DTO にして UseCase を呼び、Response で API の形にします
4. **レイヤー間の詰め替えは、項目を並べて書かずに一発で行います**
   - Request → DTO：`assign(new XxxDto(), query)`
   - エンティティ・コンディション・値オブジェクトのコンストラクター：`assign(this, fields)`
   - Entity・Condition → Model：`columnValues(テーブル, エンティティ)`・`conditionWhere(テーブル, コンディション)`
   - 値オブジェクト → Response：`toSnakeCase(vo)`
5. **エラーのクラス**は、どの層からも使うため `src/errors/` に 1 クラス 1 ファイルで置きます。`support/errors/` には基底クラス（`AppError`）とエラーの種類・値の型だけを置きます。エラーは HTTP を知らず、HTTP のステータスへの変換は共通のエラーハンドラーだけで行います
   - ただし、Infrastructure の中だけで使うエラー（設定の読み込みの `ConfigError` など）は、使う Infrastructure のディレクトリ（`infrastructure/config/` など）に置きます
6. **Support と Infrastructure の分け方**
   - `support/` には、特定の実装技術に依存しない共通処理（詰め替え・名前の変換など）と、横断的なインタフェース（ロガー・トランザクション・キャッシュなど）を置きます
   - `infrastructure/` には、特定の実装技術（Drizzle・Valkey・AWS・外部 API など）に依存する処理を置きます
   - 依存の向きは Presentation → Application → Domain です。Infrastructure は Domain・Support のインタフェースを実装し、Infrastructure を参照するのは組み立て（`bootstrap.ts`・`worker.ts`、設定の型 `Config` だけを受け取る `app.ts`）だけです
7. **`infrastructure/` は、まず技術の役割で分け、その下を接続先・技術で分けます**
   - 役割：`config`・`gateway`・`image`・`logging`・`model`・`persistence`・`queue`・`storage` など
   - 外部の API は `gateway/{サービス}/`（共通の部品は `gateway/common/`、キーが無いときの代わりは `gateway/stub/`）、SQS は `queue/sqs/`、S3・CloudFront・Valkey・メモリは `storage/`
   - ほかの層は業務の名前（`job` など）で分けます
8. **外部への接続は、接続先ごとのクラス**にします。インタフェースは Domain（`domain/{業務}/gateway/`）に置き、Controller・Service に URL や HTTP の処理を書きません

## Web・スマホ（`apps/frontend`・`apps/mobile`）

- 機能ごとに `src/features/{機能}/` に分け、その下を `components/`・`hooks/`・`types/`（ほかに、認可画面の URL などの部品は `lib/`）に分けます。機能をまたいで使うもの（どの機能にも属さない部品・処理）は `src/shared/` に置きます
  - ある機能のもの（画面の部品・フック・型）をほかの機能で使うときは、その機能の `index.ts`（`@/features/{機能}`）から読み込みます。機能の中のファイル（`@/features/{機能}/types` など）を直接読み込みません
- 画面のコンポーネントは表示だけにし、状態・API の呼び出し・画面の移動はフックに置きます
- API の型・エラーの文言・入力の検証・入力の上限は `@cloop/api`、日付・選択肢（地域・シーンなど）とその型は `@cloop/shared` のものを使い、アプリで書き直しません（型の別名も作りません）

## Review guidelines

レビュー（Codex・cubic）では、バグ・セキュリティに加えて、上の決まりから外れた変更を指摘します。特に次を確かめます。

- クラス・インタフェースと、それを定義するファイルの名前が合っているか。1 ファイルに複数のクラスを置いていないか
- `index.ts` に実装・型定義を書いていないか
- テストが `tests/` の、`src/` と同じ構成の場所にあるか
- ファイルコメントと TSDoc（`@param`・`@returns`・`@author`、実装の `{@inheritDoc}`）が付いているか
- TSDoc で、1 行に複数の文をつなげていないか（句点で改行し、1 行の中の区切りは読点にしているか）
- TSDoc の説明の途中に空行を入れていないか（空行は説明とタグの間だけ）
- TSDoc に `@see`・`{@link}` などの参照のタグを書いていないか
- 行コメント（`//`）に句点（。）を使っていないか
- メソッド・関数が 100 ステップ、クラス（ファイル）が 1000 ステップを超えていないか（空行・コメントを除く。超えていたら分け方を提案する）
- バックエンドで、リポジトリがコンディション以外のバラバラの引数を受け取っていないか。詰め替えで項目を 1 つずつ並べていないか
- バックエンドで、Support・Domain・Application・Presentation から Infrastructure を参照していないか。エラーのクラスの置き場所が決まりどおりか
- Web・スマホで、ほかの機能の中のファイルを直接読み込んでいないか。`@cloop/api`・`@cloop/shared` にあるもの（上限・日付・区分値の型）を、アプリで書き直していないか
- 振る舞い・構成の変更に合わせて、影響する `README.md` を直しているか。API 仕様に Issue の番号・設計の経緯を書いていないか

決まりから外れていても、自動生成のファイルと、決まりの例外として挙げたものは指摘しません。
