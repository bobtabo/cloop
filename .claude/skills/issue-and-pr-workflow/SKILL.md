---
name: issue-and-pr-workflow
description: >-
  cloop の Issue・コミット・PR の書き方と、マージ後の Issue クローズ手順に従って作業する際に使う。
  「Issue を作って」「コミットして」「PR を出して」「Issue をクローズして」等の指示、
  およびクローズ前のチェックリスト更新で使う。
  ブランチの流れ・PR 後の CI / CodeRabbit 対応は git-branch-strategy Skill を参照。
allowed-tools: Bash(git:*), Bash(gh:*), Bash(mktemp:*), Bash(cat:*), Bash(printf:*)
---

# issue-and-pr-workflow

bobtabo/cloop における Issue → コミット → PR → Issue クローズまでの「書き方」を定める手順書。
規約の正は Issue #10（開発規約）・#11（AI 開発・レビュー方針）であり、本 Skill はそれを実行手順に落としたもの。
食い違う場合は Issue #10・#11 を優先し、本 Skill を修正する。

## 大前提（勝手にやらないこと）

- `feature/issue-<N>` ブランチへのコミット・push は、ユーザーに確認せずに行ってよい。行ったことは報告する。
- PR の作成、Issue のクローズは、ユーザーに確認してから行う。
- `develop` / `main` への操作（直接 push、`develop` → `main` の PR 作成）は行わない、またはユーザーの明示的な指示があるときだけ行う（git-branch-strategy Skill 参照）。
- AI は PR の承認・マージを行わない。マージは人が行う。
- Issue の要件・設計にない変更を独断で行わない。必要な場合は報告して判断を求める。

## 1. Issue

### タイトル

`[<分類>] <日本語の概要>` とする。既存 Issue の分類に合わせる。

| 分類 | 用途 | 例 |
| --- | --- | --- |
| `機能要件` | 要件定義 | `[機能要件] クローゼット管理の機能詳細化` |
| `設計` | 基本設計 | `[設計] 開発環境の設計` |
| `開発基盤` | 開発ツール・Skills・CI 等の整備 | `[開発基盤] Claude Code Skills の整備` |

実装 Issue の分類名は、最初の実装 Issue を作る時点でユーザーに確認する（未確定）。

### 本文

既存 Issue の構成に合わせる。新規作成前に、同じ分類の既存 Issue を実際に読んで書式を揃える。

```markdown
## 目的

## 作業内容

- [ ] ...

## （設計方針 / 整備方針 など、Issue の種類に応じた本文）

## 完了条件

- [ ] ...

## 関連 Issues・参照ドキュメント

- #<番号>
```

- 他の Issue に触れるときは `#10` のように番号で書く。
- 設計 Issue は基本設計のみを対象とし、実装時に判断できる詳細は書かない（review-design Skill 参照）。

```bash
set -euo pipefail
NUM=59   # 必須: 参考にする既存 Issue 番号に置き換える
gh issue view "$NUM" --repo bobtabo/cloop --json title,body --jq '.title, .body'
```

### 作成

```bash
set -euo pipefail
TITLE="[開発基盤] 概要を日本語で書く"   # 必須: 置き換える
BODY_FILE=$(mktemp)
cat > "$BODY_FILE" <<'EOF'
## 目的

（プレースホルダーのまま作成しない）
EOF
gh issue create --repo bobtabo/cloop --title "$TITLE" --body-file "$BODY_FILE"
```

本文はヒアドキュメントでファイルに書き出してから `--body-file` で渡す
（`--body "$(...)"` は Markdown 中のバッククォートやドル記号がシェルに解釈されて壊れやすい）。

## 2. コミットメッセージ

書式の決まりはない。以下だけを守る（Issue #10）。

- 変更目的が分かるメッセージにする。
- 関連 Issue 番号をメッセージに含める（例: `Claude Code Skills を追加 (#59)`）。
- 1 コミット 1 目的。無関係な変更を混在させない。
- 秘密情報、ローカル専用設定（`.claude/settings.local.json`、`.env` 等）、不要な生成物をコミットしない。

```bash
set -euo pipefail
git status --short                            # 変更ファイルを確認する
git add path/to/changed_file another/file      # 変更したファイルを列挙する（git add -A / . は使わない）
git commit -m "変更目的が分かる概要 (#59)"     # 必須: 置き換える
```

## 3. PR

- head: `feature/issue-<番号>` / base: `develop`（ブランチの流れは git-branch-strategy Skill 参照）
- 原則として 1 Issue を 1 PR とする。
- タイトル: 対応 Issue 番号と変更概要を含める（例: `#59 Claude Code Skills の整備`）。
- **自動クローズの記法（`Closes` / `Fixes` / `Resolves #<番号>`）は使わない**。
  既定ブランチが `develop` のため、これらを書くと `develop` へのマージ時に Issue が自動でクローズされる。
  Issue はマージ後に実装担当 AI が対応内容を記載してクローズする（Issue #10・#11）。
  Issue との紐付けは `Refs #<番号>` で書く。

本文に含める項目（Issue #10「PR 規約」）:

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

```bash
set -euo pipefail
NUM=59                                  # 必須: 対象 Issue 番号
TITLE="#${NUM} 変更概要を日本語で書く"   # 必須: 置き換える
BRANCH="feature/issue-${NUM}"

# 実行前ガード: 現在のブランチと BRANCH が一致しているか確認する
[ "$(git rev-parse --abbrev-ref HEAD)" = "$BRANCH" ] || { echo "BRANCH が現在のブランチと違います" >&2; exit 1; }

git push -u origin "$BRANCH"
BODY_FILE=$(mktemp)
cat > "$BODY_FILE" <<'EOF'
## 対応 Issue

（ここに本文を書く。プレースホルダーのまま作成しない）
EOF
gh pr create --repo bobtabo/cloop --base develop --head "$BRANCH" --title "$TITLE" --body-file "$BODY_FILE"
```

PR 作成後の CI 待ち・CodeRabbit 指摘対応は git-branch-strategy Skill「3. レビュー監視・対応」を参照。

## 4. Issue クローズ（マージ後）

人が PR をマージした後に、実装担当 AI が行う。順序を守る（チェックリスト更新 → コメント → クローズ）。

1. Issue 本文の `- [ ]` を実態に合わせて `- [x]` に更新する。未対応の項目は `- [ ]` のまま残し、理由をコメントに書く。
2. 対応内容のコメントを付ける。含める情報: 実施内容の要約 / マージされた PR のリンク / 特記事項（見つけたスコープ外の不具合等）。
3. 作業内容・完了条件をすべて満たしている場合だけクローズする。
   未対応の項目が残っている場合はクローズせず、手順 2 のコメントで残りの扱いを報告して人の判断を待つ。

```bash
set -euo pipefail
NUM=59   # 必須: 他の Issue を誤って編集しないよう、必ず先に対象 Issue 番号へ置き換える
BODY_FILE=$(mktemp)

# 1. 本文のチェックリストを更新（取得 → 編集 → 反映）
gh issue view "$NUM" --repo bobtabo/cloop --json body --jq .body > "$BODY_FILE"
# ここで $BODY_FILE を編集し、完了した「- [ ]」を「- [x]」に置き換える
# （一括置換は未完了項目まで [x] にしてしまうため、項目ごとに確認して編集する）
gh issue edit "$NUM" --repo bobtabo/cloop --body-file "$BODY_FILE"
```

```bash
set -euo pipefail
NUM=59    # 必須: 対象 Issue 番号
PR=1      # 必須: マージ済み PR 番号
COMMENT_FILE=$(mktemp)
cat > "$COMMENT_FILE" <<'EOF'
## 対応内容

- （実施内容を箇条書き）
EOF
printf '\nマージ済み PR: https://github.com/bobtabo/cloop/pull/%s\n' "$PR" >> "$COMMENT_FILE"
gh issue comment "$NUM" --repo bobtabo/cloop --body-file "$COMMENT_FILE"
```

```bash
set -euo pipefail
NUM=59   # 必須: 対象 Issue 番号
# 未完了のチェック項目が残っていればクローズしない
# （取得を if の外で行い、取得に失敗したら set -e でここで止める）
BODY=$(gh issue view "$NUM" --repo bobtabo/cloop --json body --jq .body)
if grep -q -- '- \[ \]' <<< "$BODY"; then
  echo "未完了の項目が残っているためクローズしません" >&2; exit 1
fi
gh issue close "$NUM" --repo bobtabo/cloop
```

## やってはいけないこと

- `develop` / `main` への直接 push（必ず feature ブランチ経由の PR）
- PR の承認・マージ
- 自動クローズの記法を PR 本文やコミットメッセージに書く
- 実態と合わないチェックリスト更新（未対応項目を `- [x]` にする）
- テストを通すためにテスト自体を書き換える
- 破壊的な git 操作（`git reset --hard` / force push / `git branch -D`）を無許可で行う
