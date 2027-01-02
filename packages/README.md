<p align="center">
<a href="https://www.typescriptlang.org/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg" height="72" alt="TypeScript"></a>
</p>

<p align="center">
<a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript 6.0"></a>
</p>

## :book: 概要

Web・モバイル・バックエンドで共有する **共通パッケージ** です（[#19](https://github.com/bobtabo/cloop/issues/19)）。

- 依存の向きは、アプリ（`apps/*`）→ 共通パッケージです。共通パッケージはアプリに依存しません。
- `src/` には、画面の部品、React に依存するコード、Node.js だけで動くコードを置きません。開発用のスクリプト（`scripts/`）は Node.js で動かすため、この限りではありません。
- 公開する入り口はパッケージごとに 1 つ（`src/index.ts`）です。中のファイルを直接参照しないでください。
- ビルドはしません。TypeScript のソースのまま、各アプリのビルドの仕組み（Next.js・Expo・esbuild）が変換します。

## :file_folder: ディレクトリ構成

```text
packages/
├── api/                        # @cloop/api（@cloop/shared に依存する）
│   ├── src/
│   │   ├── index.ts            # 公開する入り口
│   │   ├── generated/          # OpenAPI から生成した型・検証のルール（手で修正しない）
│   │   ├── client/             # API クライアント
│   │   ├── validation/         # 入力の検証
│   │   └── messages/           # エラーの文言
│   ├── scripts/
│   │   └── generate.ts         # 生成のスクリプト（CI で最新かを確かめる）
│   └── tests/                  # テスト（src/ と同じ構成）
└── shared/                     # @cloop/shared
    ├── src/
    │   ├── index.ts            # 公開する入り口
    │   ├── enums/              # 区分値（コード・表示名・並び順・付帯情報）
    │   └── date/               # 日付（日本時間の今日・明日、形式の変換）
    ├── scripts/
    │   └── check-enums.ts      # OpenAPI の enum と区分値の照合（CI から呼ぶ）
    └── tests/                  # テスト（src/ と同じ構成。スクリプトのテストは tests/scripts/）
```

依存の向きは、区分値・日付（`@cloop/shared`）が下、API（`@cloop/api`）が上です。

## :bookmark: @cloop/shared

### 使い方

アプリの `package.json` に `"@cloop/shared": "workspace:*"` を加えて使います。

```ts
import { Category, Region, today, formatJapaneseDate, type Color } from '@cloop/shared';

Category.codes; // ['tops', 'bottoms', 'outer', 'shoes', 'accessories']（並び順どおり）
Category.label('tops'); // 'トップス'
Region.get('tokyo').latitude; // 35.6895
const value: unknown = 'tops';
Category.is(value); // 区分値のコードかどうか（型も絞り込む）

today(); // 日本時間の今日（'YYYY-MM-DD'）
formatJapaneseDate('2026-12-24', { weekday: true }); // '2026年12月24日（木）'
```

### 区分値

区分値の正本は、このパッケージの定義です。DB には文字列のコードで保存し、OpenAPI の `enum` はこの定義と揃えます。

| 定義 | 区分値 | 付帯情報 |
|---|---|---|
| `Category` | カテゴリー | |
| `Color` | カラー（14 の系統） | `swatch`：見本の色（マルチカラーは `null`） |
| `Thickness` | 生地の厚さ | |
| `Scene` | 着用シーン（TPO） | |
| `Feeling` | 体感評価 | |
| `WeatherCondition` | 天候 | |
| `Region` | 活動地域（47 都道府県） | `latitude`・`longitude`：都道府県庁の所在地 |
| `TemperatureTendency` | 体感の傾向 | |
| `Lifestyle` | ライフスタイル | |
| `Provider` | 認証プロバイダー | |
| `ExternalService` | 外部サービス | |
| `StaffRole` | 管理サイトのアカウントの権限 | |
| `StaffStatus` | 管理サイトのアカウントの利用状態 | |
| `ApprovalResult` | 管理サイトの利用承認の結果 | |
| `ApprovalChannel` | 管理サイトのアカウントへの操作をした場所 | |
| `StaffOperationType` | 管理サイトのアカウントへの操作 | |
| `UserStatus` | 利用者の利用状態 | |
| `UserOperationType` | 利用者への、管理サイトからの操作 | |
| `AnnouncementStatus` | お知らせの公開の状態 | |
| `PolicyKind` | 利用規約・プライバシーポリシーの種類 | |
| `PolicyVersionStatus` | 利用規約・プライバシーポリシーの版の状態 | |
| `MaintenanceStatus` | メンテナンスの状態 | |

- コードは英小文字の snake_case とし、一度使ったコードは変えません（DB に保存されるため）。表示名は変えてかまいません。
- 区分値を足す・変えるときは、OpenAPI の `enum` も合わせます。照合は `pnpm --filter @cloop/shared check:enums` で行い、CI でも確かめます。
- ジョブの種類・状態、並び順など、API の仕様で決めた値は区分値にせず、OpenAPI のコードを使います。

### 日付

日付の基準は日本時間（Asia/Tokyo）で、日付の切り替わりは日本時間の 0 時です（[#31](https://github.com/bobtabo/cloop/issues/31)）。端末のタイムゾーンには左右されません。

| 関数 | 内容 |
|---|---|
| `today`・`tomorrow` | 日本時間の今日・明日。テストで日付を固定するため、時計（`Clock`）を渡せます |
| `isOnOrBeforeToday` | 今日以前かどうか |
| `toJstDate`・`toJstDateTime` | 日時を `YYYY-MM-DD`・ISO 8601（`+09:00`）にする |
| `isDateString`・`addDays`・`compareDates` | 日付の検証・計算 |
| `formatJapaneseDate`・`formatShortDate`・`weekdayLabel` | 表示用（`2026年12月24日（木）`・`12/24（木）`） |
| `formatSlashDate`・`parseSlashDate` | 入力欄の形（`YYYY/MM/DD`）との変換 |

### テスト・型チェック

```bash
pnpm --filter @cloop/shared test
pnpm --filter @cloop/shared typecheck
pnpm --filter @cloop/shared check:enums
```

## :bookmark: @cloop/api

OpenAPI（[`docs/api-spec/openapi.yml`](../docs/api-spec/openapi.yml)）を正として、API の型・API クライアント・入力の検証・エラーの文言を持ちます（[#127](https://github.com/bobtabo/cloop/issues/127)）。

### 生成物

型（`src/generated/schema.ts`）と検証のルール（`src/generated/rules.ts`）は、OpenAPI から生成してコミットします。<br/>
OpenAPI を変えたら生成し直してください。生成物が最新でないと CI が失敗します。

```bash
pnpm --filter @cloop/api generate
```

### API クライアント（Web・スマホ）

[openapi-fetch](https://openapi-ts.dev/openapi-fetch/) に、トークンの扱いを足したものです（[#28](https://github.com/bobtabo/cloop/issues/28)・[#33](https://github.com/bobtabo/cloop/issues/33)）。

```ts
import { apiErrorOf, createApiClient, createIdempotencyKey, errorMessageOf } from '@cloop/api';

const api = createApiClient({
  baseUrl: 'https://apis.cloop.com/api',
  platform: 'native', // Web アプリは 'web'
  tokenStore, // 保存先はアプリごとに用意する（TokenStore）
  onUnauthenticated: () => router.replace('/login'),
});

const result = await api.POST('/wear-records/store', {
  params: { header: { 'Idempotency-Key': createIdempotencyKey() } }, // 再試行では同じキーを送る
  body: { worn_on: '2026-12-24', region: 'tokyo', item_ids: [1] },
});
if (result.error) {
  const error = apiErrorOf(result); // { status, message, errors }
  showMessage(errorMessageOf(error.message, error.status));
}
```

- スマホは、ログインで受け取ったユーザー ID と JWT の組を、`X-User-Id` と `Authorization: Bearer` で付けます（ログインを除く）。
- Web は、すべてのリクエストでログイン状態のクッキーを送り（`credentials: 'include'`）、CSRF 対策の `X-Requested-With` を付けます。JWT は HttpOnly のクッキーで持つため、JavaScript からは扱いません。
- `401` を受けたら（ログアウト・退会・期限切れ）、保存した組を消して `onUnauthenticated` を呼びます。ログイン状態は取り直さず、ログインし直します。
- スマホのユーザー ID と JWT の保存先（`TokenStore`）は差し替えられます（端末の安全な保存領域。テストは `createMemoryTokenStore`）。

### ログインのセッション（Web・スマホ）

`createSession` は、API クライアントとトークンの保存先をまとめ、ログインの状態の変わり目を知らせます。画面の状態（React の state など）は各アプリで持ちます。

```ts
import { createSession } from '@cloop/api';

const session = createSession({ baseUrl, platform: 'native', tokenStore });
session.subscribe((event) => {
  // expired：使っている途中でログインが切れた（案内を出す）。silent：開いたときの確認・ログアウトの最中
});
await session.restore(); // 'authenticated' | 'unauthenticated' | 'unavailable'（通信の失敗・5xx）
await session.signIn({ userId, accessToken }); // ログインの API の結果（user_id・access_token）。Web はクッキーで受け取るため null
await session.signOut(); // API の成否にかかわらず、端末の組を消す
```

### 入力の検証（バックエンド・Web・スマホ）

OpenAPI の形式のルール（`required`・`maxLength`・`minimum`・`enum`・`format`・`minItems` など）で値を確かめます（[#33](https://github.com/bobtabo/cloop/issues/33)）。

```ts
import { validateRequest, validateSchema } from '@cloop/api';

validateSchema('WearRecordCreate', input); // { ok: true, value } または { ok: false, errors }
validateRequest('listItems', { query, path, header, body }); // バックエンドの形式の検証
```

- 違反は最初で止めず、すべての項目をまとめて返します。`field` は項目の位置（`items[0].name`）、またはパラメーターの名前です。
- 文字列は前後の空白（全角を含む）を除いてから確かめます。文字数は Unicode の文字単位で数えます。
- 任意の項目は、省略・`null`・空の文字列を値なし（`null`）にします。未定義の項目は除きます。
- 改行はメモ（`memo`）だけに許し、ほかの制御文字は受け付けません。
- クエリ・パス・ヘッダーの文字列は、スキーマの型（数値・真偽値・配列）に直してから確かめます。
- 今日・明日の判定、所有権など、DB やほかの値を見ないと決まらない業務ルールは対象外です（バックエンドのドメインで確かめます）。

画面の入力の上限（選べる数・文字数）は、同じルールから取り出します。アプリで数を書き写しません。

```ts
import { requestBodyPropertyLimit, schemaPropertyLimit } from '@cloop/api';

schemaPropertyLimit('WearEvaluation', 'memo'); // 1000（文字列の長さ、配列なら要素の数）
requestBodyPropertyLimit('createItems', 'items'); // 10（操作のリクエストの本文の項目）
```

リッチテキストの本文（お知らせ・利用規約・プライバシーポリシーの Tiptap の JSON の文書）は、OpenAPI では形を決めないため、別の関数で確かめます。

```ts
import { RICH_TEXT_MAX_TEXT_LENGTH, validateRichText } from '@cloop/api';

validateRichText(body, 'body'); // 違反の一覧（正しければ空）
```

- 使える要素は、見出し（1〜3）・段落（改行を含む）・太字・斜体・下線・箇条書き・番号付きのリスト・リンク（https だけ）・画像（アップロードで返した JPEG の key か、保存済みの key。表示用の `src` は持ってよい）だけです。決めていない要素・属性・項目は違反にします
- 文字数の合計（`RICH_TEXT_MAX_TEXT_LENGTH`）・画像の枚数（`RICH_TEXT_MAX_IMAGES`）の上限と、文字も画像も無い本文（`required`）も確かめます

### エラーの文言と次の操作・参照の再試行（Web・スマホ）

| 関数・定数 | 内容 |
|---|---|
| `describeApiError(error)` | エラーの文言と、次に案内する操作（再試行・読み直し・一覧へ戻る・利用設定へ・画像を選び直す・ログイン画面へ） |
| `readWithRetry(read)` | 参照（GET）を、通信の失敗・5xx のときに数回まで自動で再試行する。登録・更新は再試行しない |
| `errorMessageOf(message, status)` | エラーの値の文言。知らない値は HTTP のステータスごとの汎用の文言にする |
| `fieldErrorMessageOf(code)` | 項目ごとの違反の文言 |
| `errorMessages`・`jobErrorMessages`・`fieldErrorMessages` | 文言の一覧 |

表示の仕方（入力欄の近く・画面の上部・ダイアログ）と次の操作の案内は、画面ごとに決めます（[#41](https://github.com/bobtabo/cloop/issues/41)）。

## :package: 主要パッケージ

| パッケージ | 用途 |
|---|---|
| `typescript` | 型定義 |
| `vitest` | テスト |
| `openapi-fetch` | 型付きの API クライアント（`@cloop/api`） |
| `openapi-typescript` | OpenAPI からの型の生成（`@cloop/api`） |
| `yaml` | OpenAPI の読み込み（生成・照合のスクリプトだけで使う） |
| `tsx` | スクリプトの実行 |
