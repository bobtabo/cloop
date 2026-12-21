<p align="center">
<a href="https://react.dev/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original-wordmark.svg" height="72" alt="React"></a>
&nbsp;&nbsp;
<a href="https://www.typescriptlang.org/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg" height="72" alt="TypeScript"></a>
&nbsp;&nbsp;
<a href="https://tailwindcss.com/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tailwindcss/tailwindcss-original.svg" height="72" alt="Tailwind CSS"></a>
&nbsp;&nbsp;
<a href="https://vite.dev/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vitejs/vitejs-original.svg" height="72" alt="Vite"></a>
&nbsp;&nbsp;
<a href="https://vercel.com/" target="_blank"><img src="https://encore.cloud/assets/resources/vercel_cover.jpg" height="72" alt="Vercel"></a>
</p>

<p align="center">
<a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19"></a>
<a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5.7"></a>
<a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"></a>
<a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" alt="Vite 6"></a>
<a href="https://vercel.com/"><img src="https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white" alt="Vercel"></a>
</p>

---

## :book: 概要

cloop スマホアプリの **UI フロー閲覧ツール** です。

画面のキャプチャと画面のつながり（遷移の契機）を 1 ページで確認できます。Vercel で Web アプリとしてデプロイし、Notion に埋め込んで閲覧することを想定しています。

キャプチャは、スマホアプリ（`apps/mobile`）をモックデータで動かした画面です。

---

## :file_folder: ディレクトリ構成

```
docs/ui-flow/
├── src/
│   ├── app/                # ページコンポーネント
│   │   ├── App.tsx         # 画面フロー
│   │   ├── components.tsx  # 画面・矢印・セクションの部品
│   │   └── flowImages.ts   # 画像パス定義
│   ├── styles/             # グローバル CSS
│   └── main.tsx            # エントリーポイント
├── public/
│   └── flow/               # 画面キャプチャ画像（*.png）
├── vite.config.ts
└── vercel.json             # Vercel 設定（Notion への埋め込みを許可）
```

pnpm ワークスペースには含めず、このディレクトリだけで完結する npm のプロジェクトとしています。

---

## :rocket: セットアップ・起動

### 1. 依存パッケージのインストール

```bash
npm install
```

### 2. 開発サーバー起動

```bash
npm run dev
```

### 3. ビルド

```bash
npm run build
```

---

## :camera: 画面キャプチャの差し替え

画像は **`public/flow/*.png`** に配置します。
差し替えは同じファイル名で上書きしてください。画面を追加する場合は、`src/app/flowImages.ts` に画像のパスを追加し、`src/app/App.tsx` に配置します。

キャプチャは iOS シミュレーター（iPhone 17・Expo Go）で撮影し、縦 1100px に縮小しています。

Expo Go の開発ツールのボタン（右下の歯車）が写らないよう、起動の URL に `__expo_disable_fab=1` を付けて起動します。その起動の間はボタンが表示されません（画面の遷移は `/--/` 付きの URL で行えば、ボタンは消えたまま）。

```bash
# 開発ツールのボタンを出さずに起動する
xcrun simctl openurl booted "exp://127.0.0.1:8081?__expo_disable_fab=1"

# 撮影したい画面を開く（例: ホーム）
xcrun simctl openurl booted "exp://127.0.0.1:8081/--/home"

# 撮影（ステータスバーの表示を固定する）
xcrun simctl status_bar booted override --time 9:41 --batteryState charged --batteryLevel 100
xcrun simctl io booted screenshot capture.png

# 縮小して配置する
sips -Z 1100 capture.png --out public/flow/home.png
```

---

## :cloud: デプロイ（Vercel）

Vercel に接続済みのリポジトリへプッシュすると自動デプロイされます（Vercel のプロジェクトのルートディレクトリは `docs/ui-flow`）。

### Notion への埋め込み

`vercel.json` の `Content-Security-Policy` の `frame-ancestors` で、埋め込みを許可する親ページのドメインを Notion に限定しています。

| ドメイン | 用途 |
| --- | --- |
| `https://*.notion.com` | Notion のアプリ（ワークスペース内の非公開ページ。`app.notion.com`） |
| `https://*.notion.so` | Notion のアプリ（旧ドメイン。`www.notion.so`） |
| `https://*.notion.site` | Notion の Web 公開ページ |

Notion の非公開ページでだけ表示されない場合は、ブラウザで開いている Notion のドメインが上の一覧に含まれているかを確認してください（Chrome の DevTools のコンソールに `frame-ancestors` 違反のエラーが出ます）。

`frame-ancestors` は埋め込む側のページを制限するだけで、URL を知っていれば誰でも直接閲覧できます。公開したくない内容は置かないでください。
