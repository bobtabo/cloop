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
> ログイン（ソーシャルログイン）・マイページ・クローゼット（一覧・絞り込み・アイテム詳細・お気に入り・編集・削除・商品情報の取得と連携の解除）・アイテム登録（撮影・画像の選択・AI 画像解析・一括登録）・ホームの天気予報・コーディネート提案（提案・再提案・元に戻す・提案結果からの着用履歴の登録）・着用履歴（一覧・絞り込み・カレンダー・詳細・登録・着用情報の編集・評価の登録と編集・削除）は API につないでいます。ホームの通知と、マイページの「マイワードローブ」のアイテム数も、まだモックの値です。<br/>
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

### ソーシャルログイン

- Google・LINE・Amazon の認可コードフローに PKCE を加えて使います（[#25](https://github.com/bobtabo/cloop/issues/25)）。`state`・PKCE の値・`nonce`（OIDC の Google・LINE）はアプリで作り（`expo-crypto`）、トークンへの交換はバックエンドが行います。
- 認可画面は WebView ではなく OS のブラウザー（認証セッション。`expo-web-browser` の `openAuthSessionAsync`）で開き、リダイレクト URI でアプリへ戻ります。戻った `state` が一致しなければ、API に送らずに失敗にします。
- 戻ってきた認可コードを `POST /auth/login`（`platform` は `ios`・`android`）に送り、返ったユーザー ID と JWT を保存します。はじめてのログインなら、マイページの利用設定（活動地域）へ案内します。
- クライアント ID が設定されていないプロバイダーのボタンは押せません（「2. 環境変数の設定」）。
- マイページでは、利用設定（バージョン付きで保存。`409` なら最新を読み込み直す）・プロバイダーの追加と解除・ログアウト・退会を行います。退会は確認のあと、連携しているプロバイダーでもう一度ログインして本人であることを確かめてから行います。
- 利用規約・プライバシーポリシーは、Web アプリのページをアプリ内のブラウザで開きます。

### ホームとコーディネート提案（[#2](https://github.com/bobtabo/cloop/issues/2)）

- ホームは、利用設定の活動地域の今日の天気予報を出典（Open-Meteo）とともに出します。活動地域が未設定なら、マイページでの設定を案内します。開いたまま日付が変わったら、新しい日の予報を読み込みます。
- 提案・再提案はジョブとして登録し、完了するまで状態を問い合わせます。カテゴリー別の候補からの入れ替えはアプリの中だけで行い、提案結果は変えません。
- 提案結果からの着用履歴の登録は冪等キーを付けて送り、通信が切れて結果が分からないときは同じキーで送り直します。明日の提案は、明日になってから登録できます。
- 提案結果がなくなっていた（保持期間が過ぎた等）ときは、条件の入力に戻して案内します。

### 着用履歴（[#3](https://github.com/bobtabo/cloop/issues/3)）

- 一覧は着用日の新しい順に読み込み、期間・着用シーン（複数）・着用したアイテムで絞り込めます。評価が未登録の履歴には「未評価」の印を付けます。
- カレンダーは月ごとに読み込み、日を押すとその日の着用履歴を開きます。
- 一覧の「＋」から、着用日・活動地域・着用シーン・着用したアイテム（クローゼットから最大 30 件）と評価を入力して登録できます。登録は冪等キーを付けて送ります。
- 詳細から、着用情報の編集・評価の登録と編集・削除ができます。ほかの端末で変わっていたときは、案内して最新の内容を読み込み直します。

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
    │   ├── wear/          # 着用履歴の詳細・カレンダー・登録・着用情報の編集
    │   ├── suggest/       # コーディネート提案（条件入力 → 候補／全身コーデ → 結果・再提案 → 着用履歴の登録）
    │   ├── auth/callback.tsx  # 認可画面からアプリのスキームで戻ったときの画面（元の画面に戻すだけ）
    │   ├── login.tsx
    │   └── index.tsx      # 起動画面
    ├── features/          # 機能単位（auth・home・closet・registration・outfit・history・mypage）。auth/lib/ に認可画面の URL・PKCE・プロバイダーの設定
    │   └── <feature>/
    │       ├── components/  # 画面・部品
    │       ├── hooks/       # 画面ロジック
    │       └── types/       # 型定義
    ├── shared/
    │   ├── api/           # API の URL（環境変数）・API を呼ぶ fetch・ジョブの完了の待ち合わせ
    │   ├── components/    # 共通コンポーネント（文字・ボタン・写真・ダイアログ・トースト・空・エラー・オフライン等）
    │   ├── hooks/         # 共通の Hooks（通信の状態・今日の日付・アプリが前面に戻ったとき・画面を開いているかなど）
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
| `expo-web-browser` | 認可画面（認証セッション）・利用規約などをアプリ内のブラウザで開く |
| `expo-crypto` | `state`・PKCE の値・`nonce` の乱数と、PKCE の SHA-256、画像・冪等キーの ID |
| `expo-camera` | アイテム登録の撮影（アプリのカメラの画面） |
| `expo-image-picker` | アイテム登録の画像の選択（OS の写真の選択画面。ライブラリー全体を読む権限は求めない） |
| `expo-image-manipulator` | アップロードの前の縮小・JPEG への変換（EXIF を含めない） |
| `jest-expo`・`@testing-library/react-native` | 単体テスト |

### アイテム登録の画像

- 撮影はアプリのカメラの画面（`expo-camera`）で、画像の選択は OS の写真の選択画面（`expo-image-picker`）で行います。カメラ・写真の使用の説明文は `app.json` の各プラグインの設定にあります。
- 画像は長辺を 2048px に縮めた JPEG にしてから、署名付き URL（POST）でストレージの一時領域に送ります。再エンコードで EXIF（位置情報など）も除きます（[#24](https://github.com/bobtabo/cloop/issues/24)）。
- 解析はジョブとして登録し、完了するまで状態を問い合わせます。登録は冪等キーを付けて送り、通信が切れて結果が分からないときは同じキーで送り直します。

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

ソーシャルログインのクライアント ID と、利用規約などを開く Web アプリの URL も環境変数で決めます。クライアント ID は各プロバイダーに登録したスマホアプリのもので、秘密の値ではありません（シークレットはバックエンドだけが持つ）。設定していないプロバイダーのボタンは押せません。

| 環境変数 | 内容 |
|---|---|
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Google の iOS 用のクライアント ID。クライアント ID を逆にしたスキーム（`com.googleusercontent.apps.…:/oauthredirect`）で戻ります |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | Google の Android 用のクライアント ID。パッケージ名のスキーム（`com.cloop.mobile:/oauthredirect`）で戻ります。Google の Android 用のクライアントは、既定ではカスタム URI スキームでの戻りを受け付けないため、Google Cloud Console のクライアントの「詳細設定」で「カスタム URI スキームを有効にする」をオンにしておきます |
| `EXPO_PUBLIC_LINE_CHANNEL_ID` | LINE のチャネル ID |
| `EXPO_PUBLIC_AMAZON_CLIENT_ID` | Amazon のクライアント ID |
| `EXPO_PUBLIC_AUTH_REDIRECT_URI` | LINE・Amazon から戻るリダイレクト URI（省略すると `cloop://auth/callback`）。いまはアプリのスキームだけに対応しています。プロバイダーが `https` しか受け付けないときは、ユニバーサルリンク・アプリリンク（アプリの設定と、Web のドメインに置く関連付けのファイル）を用意してから、その URL を入れます |
| `EXPO_PUBLIC_WEB_BASE_URL` | Web アプリの URL（省略すると `http://localhost:3001`。iOS のシミュレーターからだけ届くため、実機ではデプロイした Web アプリの URL を入れます） |

Google の iOS 用・Android 用のスキームは、`app.config.js` でアプリに登録します（Expo Go では登録できないため、実際のログインは開発ビルドで確かめます）。

プロバイダーへの登録では、次のアプリの識別子を使います（`app.json`）。

| 項目 | 値 |
|---|---|
| iOS のバンドル ID | `com.cloop.mobile` |
| Android のパッケージ名 | `com.cloop.mobile` |

Google の Android 用のクライアントには、署名の証明書の SHA-1 も登録します。ローカルの開発ビルドの値は、デバッグ用のキーストアから取り出します（パスワードは `android`）。

```bash
keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android | grep SHA1
```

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

認可画面（`expo-web-browser`）・乱数とハッシュ（`expo-crypto`）も偽物にし、認可画面から戻った結果をテストで決めます。<br/>
アイテム登録のテストでは、カメラ・写真の選択画面・画像の変換（`expo-camera`・`expo-image-picker`・`expo-image-manipulator`）も偽物にし、署名付き URL への送信は `fetch` を差し替えて確かめます。<br/>
カメラの権限・通信の切断・ソーシャルログイン（実際のプロバイダーの認可画面）・画像の選択は、実機（開発ビルド）で手動で確かめます。スマホの E2E の自動化は対象外です。
