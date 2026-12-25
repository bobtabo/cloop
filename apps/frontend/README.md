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
バックエンドとの通信方式、API 仕様の参照先は検討中です。

> [!NOTE]
> 現在は要件定義・設計段階のため、実装はまだありません。<br/>
> 記載のバージョンは採用予定のもので、実装時に確定します。

## :building_construction: アーキテクチャ

**Feature-Based ＋ Custom Hooks** 構成とする予定です。<br/>
詳細なレイヤー構成やバックエンドとの通信経路は検討中です。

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
API クライアント
    │  HTTP リクエスト（検討中）
    ▼
バックエンド API
```

## :file_folder: ディレクトリ構成

検討中です。

## :package: 主要パッケージ

| パッケージ | 用途 |
|---|---|
| `next` | フレームワーク（App Router） |
| `react` | UI ライブラリ |
| `tailwindcss` | ユーティリティファースト CSS |
| `vitest` | 単体テスト |
| `@playwright/test` | E2E テスト |

HTTP クライアント、状態管理などのその他のパッケージは検討中です。

## :rocket: セットアップ

### 1. 依存パッケージのインストール

Node.js はリポジトリのルートの `.nvmrc`（24 系）に合わせます。リポジトリのルートで実行します。

```bash
pnpm install
```

### 2. 環境変数の設定

検討中です（Web アプリの基盤の Issue で決めます）。

### 3. 起動

リポジトリのルートで実行し、`http://localhost:3000` を開きます。

```bash
pnpm frontend
```

ビルド（静的エクスポート）は `pnpm --filter @cloop/frontend build` で、`out/` に出力されます。

## :test_tube: テスト

単体テストに Vitest、E2E テストに Playwright を利用する予定です。<br/>
実行方法は検討中です。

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
