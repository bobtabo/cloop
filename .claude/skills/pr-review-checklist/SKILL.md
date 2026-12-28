---
name: pr-review-checklist
description: >-
  cloop の PR をレビューする際に使う（自分の PR の自己点検、AI レビュー（cubic・Codex）の指摘の切り分け、他の AI や人の PR のレビュー）。
  「PR をレビューして」「cubic の指摘を見て」「Codex の指摘を見て」「差分を確認して」等の指示で使う。
  Issue の要件・設計、アーキテクチャ（Issue #15〜#17）、開発規約（Issue #10）との整合を確認する。
  CI 待ちや指摘への返信操作は git-branch-strategy Skill を参照。
allowed-tools: Bash(git:*), Bash(gh:*), Bash(rg:*), Bash(mktemp:*), Bash(cat:*)
---

# pr-review-checklist

PR のレビュー観点と手順を定める。目的は次の 2 つ。

- 対応 Issue の要件・設計、アーキテクチャ、開発規約から外れた変更を見落とさない。
- 指摘が「この PR で入った問題」か「既存の問題」かを取り違えない。

## 0. 前提: Issue と差分を把握する

差分より先に、対応 Issue を読む。レビュー観点は「差分の行」だけでなく「Issue の作業内容・完了条件を満たしているか」も含める。

```bash
set -euo pipefail
REPO=bobtabo/cloop
PR=1      # 必須: レビュー対象の PR 番号に置き換える
ISSUE=59  # 必須: 対応 Issue 番号（PR 本文の Refs #<番号>）に置き換える

gh pr view "$PR" --repo "$REPO" --json title,body,baseRefName,headRefName,additions,deletions \
  --jq '"\(.title)\n\(.baseRefName) <- \(.headRefName)  +\(.additions)/-\(.deletions)\n\n\(.body)"'
gh pr diff "$PR" --repo "$REPO" --name-only

# 対応 Issue を読む
gh issue view "$ISSUE" --repo "$REPO" --json title,body --jq '.title, .body'

# 差分コマンドが現在のブランチを見ないよう、PR の head と比較元を専用 ref に固定する
BASE=$(gh pr view "$PR" --repo "$REPO" --json baseRefName --jq .baseRefName)
git fetch origin "pull/${PR}/head:refs/pr/${PR}" "$BASE"
REV="refs/pr/${PR}"
BASE_REV="origin/${BASE}"
git diff --stat "$BASE_REV...$REV"
```

自分のブランチを自己点検する場合は `REV=HEAD`、`BASE_REV=origin/develop` とする。
`refs/pr/<番号>` は読み取り専用。その PR を自分で修正する場合は実ブランチを checkout する。

## 1. 要件・設計との整合

- Issue の作業内容・完了条件をすべて満たしているか。満たさない項目は PR 本文に理由が書かれているか。
- Issue の要件・設計にない変更が含まれていないか（Issue #10「PR 規約」4）。
- 関連する要件 Issue（#1〜#5）の決定事項と矛盾していないか。
  例: アイテムは論理削除（保有有無）のみで物理削除しない、退会時は論理削除済みも含め物理削除する、など。

## 2. アーキテクチャとの整合

### バックエンド（Issue #15）

- 依存方向: Presentation → Application → Domain、Infrastructure → Domain。逆流していないか。
- Domain が Hono・Drizzle 等のフレームワークや DB に依存していないか。
- リポジトリのインタフェースは Domain、実装は Infrastructure にあるか。
- UseCase はユースケース単位のクラスで、共通処理だけを Service に置いているか。
- ディレクトリは「レイヤー → 業務単位 → 技術要素」の順か。各ディレクトリの責務（route / controller / usecase / service / dto / condition / entity / valueobject / repository / enum / cache / model / persistence）に沿った配置か。

### フロントエンド・スマホアプリ（Issue #16・#17）

- Feature-Based: 機能単位で `src/features/<feature>/` にまとめているか。`src/app` にロジックが残っていないか。
- Custom Hooks: 表示（components）と状態管理・画面ロジック（hooks）が分離されているか。
- アプリ内の共通処理は `src/shared/`、アプリ間の共通コードは `packages/` にあるか。
- ある feature が別の feature の内部実装に直接依存していないか。

### 実装の決まり（AGENTS.md）

- ファイルの分け方・テストの置き場所・TSDoc・バックエンドの層の分け方は、ルートの `AGENTS.md` の決まりに合っているか。観点は「Review guidelines」、機械的な確かめ方は coding-rules Skill を参照する。

レイヤーとディレクトリは厳密には一致させない方針のため、配置は「責務の目安」に照らして判断する。
目安から外れていても合理的な理由があれば指摘しない。

## 3. 指摘の切り分け（この PR の問題か、既存の問題か）

cubic・Codex や他のレビューで指摘を受けたら、まず「その挙動はこの PR で変わったのか」を確認する。

```bash
set -euo pipefail
FILE=apps/backend/src/xxx.ts   # 必須: 指摘されたファイル
# この PR で当該ファイルのどこが変わったか
git diff "$BASE_REV...$REV" -- "$FILE"
# 履歴を追う（--follow でリネームを越える）
git log --oneline --follow -5 "$REV" -- "$FILE"
```

指摘箇所が差分に含まれるかだけで判定しない。変更前後で、その箇所に到達する経路（呼び出し元・入力）と結果がどう変わるかで判定する。

| 判定 | 条件 | 対応 |
| --- | --- | --- |
| この PR の問題 | 指摘箇所が本 PR の差分に含まれ挙動が変わっている。または、未変更のコードでも本 PR が追加した呼び出し・入力によって新たに問題が起きる | この PR で修正する |
| 既存の問題 | 本 PR が無くても、`develop` で同じ経路・入力から同じ問題が起きる | この PR では直さない。別 Issue 化を提案する |
| 指摘が的外れ | 実際のコード・仕様と合っていない | 修正せず、根拠を添えて返信する |
| スコープ外 | Issue で対象外と明記済み、または別 Issue で扱う範囲 | 修正せず、その旨を返信する |

- 既存の問題を勝手に直さない。修正範囲を広げる場合はユーザーの判断を待つ。
- ファイル移動を伴う PR では `git diff -M20% --name-status "$BASE_REV...$REV"` で純粋な移動（`R100`）と中身の変更（`R<100`）を分け、後者だけ中身を確認する。

## 4. ドキュメントの整合

次の変更では、対応するドキュメントが同じ PR で更新されているか確認する（更新しない場合は理由が PR 本文にあるか）。

| 変更 | 確認するドキュメント |
| --- | --- |
| API のエンドポイント・リクエスト・レスポンス | `docs/api-spec/`（OpenAPI） |
| レイヤー・コンポーネント構成 | アーキテクチャ設計の Issue（#15〜#17。人に確認する） |
| テーブル・カラム・制約などの DB 構造 | `docs/database/`（DBML）と、そこから生成した Drizzle ORM のスキーマ・マイグレーション |
| 起動手順・ディレクトリ構成 | 各ディレクトリの `README.md` |
| 開発規約・アーキテクチャのルール自体 | 対応する設計 Issue（人に確認する） |

設計成果物の正本（Notion と `docs/` の役割分担）は Issue #57 で決まる。決まるまでは上記を目安にする。

## 5. 共通チェック項目

- テストが追加・更新されているか。テストを通すためにテスト自体を書き換えていないか。
- Lint・型チェック・テスト・ビルドの結果が PR 本文にあるか。未実施の項目に理由があるか。
- 秘密情報（API キー・トークン・`.env` の実値）が差分に含まれていないか。
- ユーザー間のデータ分離（他ユーザーのデータを参照・更新できないか）と認可漏れがないか。
- PR 本文に自動クローズの記法（`Closes` / `Fixes` / `Resolves #<番号>`）が含まれていないか（issue-and-pr-workflow Skill）。
- 依存ライブラリの追加・更新に必要性の説明があるか。無関係な更新が混ざっていないか。

## 6. レビュー結果の残し方

- 指摘は【必須】と【提案】に分けて書く。
  - 【必須】: 要件・設計との不整合、アーキテクチャ違反、不具合、セキュリティ上の問題、テスト不足
  - 【提案】: 可読性や命名の改善など、対応しなくてもマージを妨げないもの
- 他の PR をレビューする場合は、該当行へのレビューコメントとして残す。
- 自分の PR の自己点検結果は、PR 本文の「テスト」に追記する。
- スコープ外の不具合を見つけた場合は、その PR で直させず別 Issue 化を提案する。
- AI は PR を承認（Approve）しない。マージの担当は git-branch-strategy Skill「マージの担当」に従う（`develop` へは収束後に AI がマージし、`main` へはユーザーに確認する）。
