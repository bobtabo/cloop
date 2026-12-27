<p align="center">
<a href="https://reactnative.dev/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/reactnative/reactnative-original.svg" height="72" alt="React Native"></a>
&nbsp;&nbsp;
<a href="https://expo.dev/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/expo/expo-original.svg" height="72" alt="Expo"></a>
&nbsp;&nbsp;
<a href="https://www.typescriptlang.org/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg" height="72" alt="TypeScript"></a>
&nbsp;&nbsp;
<a href="https://developer.apple.com/ios/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/apple/apple-original.svg" height="72" alt="iOS"></a>
&nbsp;&nbsp;
<a href="https://developer.android.com/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/android/android-original.svg" height="72" alt="Android"></a>
</p>

<p align="center">
<a href="https://reactnative.dev/"><img src="https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black" alt="React Native 0.88"></a>
<a href="https://expo.dev/"><img src="https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white" alt="Expo SDK 58"></a>
<a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript 6.0"></a>
<a href="https://developer.apple.com/ios/"><img src="https://img.shields.io/badge/iOS-16.4%2B-000000?logo=apple&logoColor=white" alt="iOS 16.4+"></a>
<a href="https://developer.android.com/"><img src="https://img.shields.io/badge/Android-7.0%2B%20(API%2024)-3DDC84?logo=android&logoColor=white" alt="Android 7.0+ (API 24)"></a>
</p>

## :book: 概要

cloop の **モバイルアプリケーション** 実装です。

服の撮影・登録、AI によるコーディネート提案、着用履歴の登録などをスマートフォンから利用できるようにします。<br/>
バックエンドの API は、共通パッケージ（`@cloop/api`）の API クライアントで呼びます。

> [!NOTE]
> API に接続する土台（API クライアント・ログインの状態・エラー・オフラインの表示）はできていますが、画面はまだモックデータで動作します。各機能の画面は、機能ごとの Issue で API につなぎます。<br/>
> ログイン画面のボタンもモックのログインで、ソーシャルログインは #146 で作ります。<br/>
> デザインは Figma Make で作成した UI（bobtabo/cloop-ui）を移行したものです。

## :building_construction: アーキテクチャ

Web フロントエンドと同様に **Feature-Based ＋ Custom Hooks** 構成です（#17）。<br/>
画面表示（components）と画面ロジック（hooks）を分離し、機能単位で関連コードをまとめます。<br/>
画面遷移は Expo Router のファイルベースルーティングです。状態管理のライブラリは使わず、React の Context と Hooks で持ちます。

### API とログインの状態

- API クライアントは `@cloop/api` の `createSession` で作り、`useApi()` で取り出します（`features/auth`）。
- ログインで受け取ったユーザー ID と JWT の組は、端末の安全な保存領域（iOS の Keychain・Android の Keystore。`expo-secure-store`）に保存します。別の端末へのバックアップ・移行には含めません（[#28](https://github.com/bobtabo/cloop/issues/28)）。
- 起動画面で、保存した組のログイン状態を確かめ（`GET /auth/me`）、ログイン中ならホーム、そうでなければログイン画面へ進みます。通信の失敗などで確かめられなかったときは、再試行の操作を出します。
- 使っている途中で `401` になったら、ログイン画面へ戻して「もう一度ログインしてください」と出します。
- エラーの文言と次の操作は `describeApiError`、参照の自動の再試行は `readWithRetry`（どちらも `@cloop/api`）を使います。
- 区分値（カテゴリー・カラー・地域など）は `@cloop/shared` のコードで持ち、画面には表示名（`Category.label` など）を出します。

### 共通の表示（[#41](https://github.com/bobtabo/cloop/issues/41)）

| 部品 | 使う場面 |
|---|---|
| `EmptyState` | 空の表示（何も無いことと、次にすることの案内） |
| `ErrorState` | 読み込みの失敗と「再試行」 |
| `OfflineBanner` | 通信が切れているあいだ、画面の上に「オフラインです」と出す（ルートに置く） |
| `PillButton` の `submit`・`busy` | サーバーに送るボタンは、オフラインのあいだ・送信中は押せない |

## :file_folder: ディレクトリ構成

```
apps/mobile/
├── app.json
├── assets/
│   └── images/            # モック用の画像（Figma Make のサンプル）
├── tests/                 # 単体テスト（src/ と同じ構成）と準備（setup.ts。端末の機能の偽物）
└── src/
    ├── app/               # ルーティングのみ（Expo Router）。画面コンポーネントを呼び出す
    │   ├── (tabs)/        # ボトムタブ（ホーム・クローゼット・着用履歴・マイページ）
    │   ├── items/[id].tsx # アイテム詳細
    │   ├── items/new/     # アイテム登録（撮影・選択 → AI 解析 → 確認・編集 → 完了）
    │   ├── wear/          # 着用履歴の詳細・カレンダー
    │   ├── suggest/       # コーディネート提案（条件入力 → 候補／全身コーデ → 結果・再提案 → 着用履歴の登録）
    │   ├── login.tsx
    │   └── index.tsx      # 起動画面
    ├── features/          # 機能単位（auth・home・closet・registration・outfit・history・mypage）
    │   └── <feature>/
    │       ├── components/  # 画面・部品
    │       ├── hooks/       # 画面ロジック
    │       └── types/       # 型定義
    ├── shared/
    │   ├── api/           # API の URL（環境変数）と、API を呼ぶ fetch
    │   ├── components/    # 共通コンポーネント（文字・ボタン・写真・ダイアログ・トースト・空・エラー・オフライン等）
    │   ├── hooks/         # 共通の Hooks（通信の状態など）
    │   └── theme/         # デザイントークン（色・余白・角丸・文字・影）
    └── mocks/             # バックエンド連携までの仮データとメモリ上の状態
```

## :package: 主要パッケージ

| パッケージ | 用途 |
|---|---|
| `react-native` | UI フレームワーク |
| `expo` | 開発・ビルド基盤 |
| `expo-router` | 画面遷移（ファイルベースルーティング） |
| `react-native-svg` | アイコン・グラデーション |
| `@expo-google-fonts/noto-sans-jp` | フォント（Noto Sans JP） |
| `react-native-safe-area-context` | Safe Area（ノッチ・ホームインジケーター） |
| `@cloop/api`・`@cloop/shared` | API の型・API クライアント・エラーの文言・区分値・日付（共通パッケージ） |
| `expo-secure-store` | トークンの保存（端末の安全な保存領域） |
| `@react-native-community/netinfo` | 通信の状態（オフラインの表示） |
| `jest-expo`・`@testing-library/react-native` | 単体テスト |

カメラ・画像選択などのその他のパッケージは、機能ごとの Issue で加えます。

## :rocket: セットアップ

### 1. 依存パッケージのインストール

リポジトリのルートで実行します（pnpm Workspaces）。

```bash
pnpm install
```

### 2. 環境変数の設定

API の URL を `EXPO_PUBLIC_API_BASE_URL` で決めます（末尾の `/api` まで）。省略すると `http://localhost:8787/api`（ホストの `pnpm backend`）につなぎます。これは iOS のシミュレーターからだけ届きます。<br/>
値はアプリの JavaScript に埋め込まれるため、秘密の値は入れません。`apps/mobile/.env.example` をコピーして `.env.local` を作ります（`.env.local` はコミットしません）。

```bash
cp apps/mobile/.env.example apps/mobile/.env.local
```

| つなぐ先 | `EXPO_PUBLIC_API_BASE_URL` |
|---|---|
| ホストのバックエンド（iOS のシミュレーター） | `http://localhost:8787/api`（省略可） |
| ローカルの環境（実機・Android のエミュレーター） | `https://<ngrok のドメイン>/restapis/cloop/local/_user_request_/api` |

実機からは、ngrok でローカルの環境を公開してつなぎます（手順は [infra/docker/README.md](../../infra/docker/README.md) の「スマホの実機から接続する」）。<br/>
ngrok の URL のときは、無料プランの警告ページを挟まないよう、アプリが `ngrok-skip-browser-warning` ヘッダーを付けます。<br/>
ngrok の URL は公開されるため、使い終わったら止めてください。環境変数を変えたら、`pnpm start --clear` で起動し直します。

### 3. 起動

```bash
cd apps/mobile
pnpm ios       # iOS シミュレーター（Expo Go）
pnpm android   # Android エミュレーター（Expo Go）
```

型チェック:

```bash
pnpm typecheck
```

## :test_tube: テスト

部品と Hooks の単体テストを、jest-expo と Testing Library で動かします（[#52](https://github.com/bobtabo/cloop/issues/52)）。<br/>
端末の機能（安全な保存領域・通信の状態）は `tests/setup.ts` で偽物にします。

```bash
pnpm --filter @cloop/mobile test
```

カメラの権限・通信の切断・ソーシャルログイン・画像の選択は、実機（開発ビルド）で手動で確かめます。スマホの E2E の自動化は対象外です。
