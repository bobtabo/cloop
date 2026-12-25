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
└── shared/                     # @cloop/shared
    ├── src/
    │   ├── index.ts            # 公開する入り口
    │   ├── enums/              # 区分値（コード・表示名・並び順・付帯情報）
    │   └── date/               # 日付（日本時間の今日・明日、形式の変換）
    └── scripts/
        └── check-enums.ts      # OpenAPI の enum と区分値の照合（CI から呼ぶ）
```

API の型・クライアント・入力の検証・エラーの文言は、[#127](https://github.com/bobtabo/cloop/issues/127) で追加します。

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

## :package: 主要パッケージ

| パッケージ | 用途 |
|---|---|
| `typescript` | 型定義 |
| `vitest` | テスト |
| `yaml` | OpenAPI の読み込み（区分値の照合スクリプトだけで使う） |
| `tsx` | 照合スクリプトの実行 |
