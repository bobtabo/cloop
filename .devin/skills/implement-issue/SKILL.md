---
name: implement-issue
description: >-
  cloop の GitHub Issue に基づいて実装し、テストを実行して develop への PR を作成するまでの手順。
  「Issue #N を実装して」「この Issue に対応して」等の指示で使う。
  PR 作成後の CI・レビュー指摘への対応は handle-pr-feedback、マージ後の Issue クローズは close-issue-after-merge を使う。
---

# implement-issue

bobtabo/cloop の Issue を実装し、`develop` への PR を作成するまでの手順。
規約の正は Issue #10（開発規約）・#11（AI 開発・レビュー方針）、アーキテクチャの正は #15〜#17。

> `.claude/skills/` は Claude Code 用の Skill。Devin は `.devin/skills/` の Skill に従う。

## 大前提

- AI は PR を承認（Approve）しない。`develop` へのマージは、CI と AI レビューが収束したら handle-pr-feedback の手順で行う（ユーザーへの確認は不要）。`main` への PR の作成・マージは行わない。
- Issue の要件・設計にない変更を独断で行わない。必要な場合は作業を止め、理由を添えて判断を求める。
- `develop` / `main` に直接 push しない。
- 秘密情報、ローカル専用設定（`.env`、`.claude/settings.local.json` 等）、不要な生成物をコミットしない。

## 1. Issue と設計を読む

1. 対象 Issue の本文とコメントをすべて読む。作業内容・完了条件を確認する。
2. 関連 Issue（本文の「関連 Issues」）を読む。特に次を確認する。
   - 要件 Issue（#1〜#5）の決定事項
   - アーキテクチャ（バックエンド #15、Web #16、スマホアプリ #17）
   - 開発規約（#10）
3. 変更するディレクトリの `README.md` を読む。
4. ルートの `AGENTS.md`（実装の決まり）を読む。実装中とコミット前の確かめ方は coding-rules Skill に従う。

```bash
NUM=59   # 対象 Issue 番号に置き換える
gh issue view "$NUM" --repo bobtabo/cloop --comments
```

不明点・矛盾があれば、実装を始める前に質問する。推測で埋めない。

## 2. ブランチを作る

`develop` から `feature/issue-<Issue番号>` を作る。Issue 番号を含まないブランチ名は使わない。

```bash
set -euo pipefail
NUM=59   # 対象 Issue 番号に置き換える
git checkout develop
git pull --ff-only origin develop
git checkout -b "feature/issue-${NUM}"
```

## 3. 実装する

アーキテクチャに沿って実装する。

| 対象 | 守ること |
| --- | --- |
| バックエンド（`apps/backend`） | DDD + クリーンアーキテクチャ。依存方向は Presentation → Application → Domain、Infrastructure → Domain。ディレクトリは「レイヤー → 業務単位 → 技術要素」の順。UseCase はユースケース単位のクラス、共通処理は Service |
| Web（`apps/frontend`） | Feature-Based + Custom Hooks。`src/app` はルーティングのみ、機能は `src/features/<feature>/`（components / hooks / types / api）、アプリ内共通は `src/shared/` |
| スマホアプリ（`apps/mobile`） | Web と同じ構成。Expo Router に従う |
| アプリ間の共通コード | `packages/` |

- 1 Issue 1 PR を原則とする。
- 共通処理の重複を避ける。ただし、根拠のない共通化や無関係なリファクタリングはしない。
- ライブラリの追加・更新は必要なものだけにし、PR に理由を書く。
- 詳細設計は設計書として残っていない。Issue と基本設計の範囲で、実装時に判断してよい。
  ただし、基本設計に影響する変更が必要になった場合は人に確認する。

## 4. テストと確認

Lint・型チェック・テスト・ビルドを実行する。コマンドは対象アプリの `package.json` と `README.md` を確認する（構成が確定する前に推測で固定しない）。

- 実装に対応するテストを追加・更新する。
- テストを通すためにテスト自体を書き換えない。
- 失敗が既存の問題で、この Issue と無関係な場合は直さず、PR の「未対応事項」に書く。

## 5. コミット

コミットメッセージの書式は決まっていない。次だけを守る。

- 変更目的が分かるメッセージにする。
- 関連 Issue 番号を含める（例: `アイテム一覧 API を追加 (#59)`）。
- 1 コミット 1 目的。無関係な変更を混ぜない。
- `git add -A` / `git add .` は使わず、変更したファイルを指定する。
- **`Closes` / `Fixes` / `Resolves #<番号>` を書かない**（既定ブランチが `develop` のため、マージ時に Issue が自動でクローズされてしまう）。

## 6. PR を作る

- base: `develop` / head: `feature/issue-<番号>`
- タイトル: 対応 Issue 番号と変更概要（例: `#59 アイテム一覧 API の追加`）
- Issue へのリンクは `Refs #<番号>` で書く。自動クローズの記法は使わない。

本文（Issue #10「PR 規約」の項目）:

```markdown
## 対応 Issue

Refs #<番号>

## 目的・変更概要

## 影響範囲

（変更したアプリケーション・共通パッケージ）

## API・DB・環境変数・依存ライブラリの変更

（なし / あり：内容）

## テスト

（実行したコマンドと結果。未実施の項目と理由）

## スクリーンショット

（UI 変更時、取得可能な場合）

## 未対応事項・既知の制約・レビュー時の確認事項
```

PR を作ったら、handle-pr-feedback の手順で CI とレビューを監視する。

## やってはいけないこと

- PR の承認（Approve）、収束していない PR のマージ
- `develop` / `main` への直接 push、`main` への PR 作成
- Issue にない変更、無関係なリファクタリング
- 自動クローズの記法を使う
- 破壊的な git 操作（force push、`git reset --hard` 等）を無許可で行う
