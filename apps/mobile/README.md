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
バックエンドとの通信方式は検討中です。

> [!NOTE]
> 現在は UI 設計の確認段階です（#67）。画面はモックデータで動作し、バックエンド連携・認証は行いません。<br/>
> デザインは Figma Make で作成した UI（bobtabo/cloop-ui）を移行したものです。

## :building_construction: アーキテクチャ

Web フロントエンドと同様に **Feature-Based ＋ Custom Hooks** 構成です（#17）。<br/>
画面表示（components）と画面ロジック（hooks）を分離し、機能単位で関連コードをまとめます。<br/>
画面遷移は Expo Router のファイルベースルーティングです。状態管理の方式は #41 で決定します。

## :file_folder: ディレクトリ構成

```
apps/mobile/
├── app.json
├── assets/
│   └── images/            # モック用の画像（Figma Make のサンプル）
└── src/
    ├── app/               # ルーティングのみ（Expo Router）。画面コンポーネントを呼び出す
    │   ├── (tabs)/        # ボトムタブ（ホーム・クローゼット・着用履歴・マイページ）
    │   ├── items/[id].tsx # アイテム詳細
    │   ├── items/new/     # アイテム登録（撮影・選択 → AI 解析 → 確認・編集 → 完了）
    │   ├── wear/          # 着用履歴の詳細・カレンダー
    │   ├── suggest/       # コーディネート提案（条件入力 → 候補／全身コーデ → 結果・再提案 → 着用履歴の登録）
    │   ├── outfit.tsx     # おすすめのコーディネート
    │   ├── login.tsx
    │   └── index.tsx      # 起動画面
    ├── features/          # 機能単位（auth・home・closet・registration・outfit・history・mypage）
    │   └── <feature>/
    │       ├── components/  # 画面・部品
    │       ├── hooks/       # 画面ロジック
    │       └── types/       # 型定義
    ├── shared/
    │   ├── components/    # 共通コンポーネント（文字・ボタン・写真・ダイアログ・トースト等）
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

カメラ・画像選択、HTTP クライアントなどのその他のパッケージは検討中です。

## :rocket: セットアップ

### 1. 依存パッケージのインストール

リポジトリのルートで実行します（pnpm Workspaces）。

```bash
pnpm install
```

### 2. 環境変数の設定

現時点では不要です。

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

検討中です。
