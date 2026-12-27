---
name: git-branch-strategy
description: >-
  cloop のブランチ運用（main > develop > feature/issue-N。一段上のブランチへ PR でマージ）に沿って
  ブランチを切る・PR を作る・PR 後の CI 待ちと AI レビュー（cubic・Codex）の指摘対応を行う際に使う。
  「ブランチを切って」「PR を出して」「レビュー指摘に対応して」等の指示で使う。
  Issue・コミット・PR の文面の書き方は issue-and-pr-workflow Skill を参照。
allowed-tools: Bash(git:*), Bash(gh:*), Bash(jq:*), Bash(awk:*), Bash(sort:*), Bash(comm:*),
  Bash(printf:*), Bash(sleep:*), Bash(seq:*), Bash(echo:*)
---

# git-branch-strategy

bobtabo/cloop のブランチの流れと、PR を出した後に繰り返す作業を定める手順書。
規約の正は Issue #10（開発規約）・#11（AI 開発・レビュー方針）。
Issue・コミット・PR の書式は issue-and-pr-workflow Skill が正。

## ブランチの流れ

基本は `main` > `develop` > `feature/issue-<N>` の 3 段。**変更は必ず一段上のブランチへ PR でマージする**。

| ブランチ | 派生元 | マージ先 | 用途 |
| --- | --- | --- | --- |
| `main` | - | - | 安定版 |
| `develop` | `main` | `main`（PR） | 開発成果の統合。既定ブランチ |
| `feature/issue-<N>` | `develop` | `develop`（PR） | Issue 単位の作業 |

- release / hotfix ブランチは使わない。
- `main` への反映は `develop` → `main` の PR で行う。`feature` から `main` への PR は作らない。
- `develop` / `main` への直接 push は禁止。
- `feature/issue-<N>` へのコミット・push と PR の作成は、ユーザーに確認せずに行ってよい。行ったことは報告する。
- Issue 番号を含まないブランチ名（`feature/add-skill` 等）は作らない。Issue が無い場合は先に Issue を作る。
- 作業完了後の `feature` ブランチは削除を基本とする。

## マージの担当

| マージ | 担当 |
| --- | --- |
| `feature` → `develop` | AI。CI が成功し、AI レビューが収束したら（3.4）、ユーザーに確認せずにマージしてよい |
| `develop` → `main` | PR の作成は AI が確認せずに行ってよい。**マージはユーザーに確認してから行う** |

- AI は PR を承認（Approve）しない。
- `feature` → `develop` は `gh pr merge <PR> --merge --delete-branch` でマージする。`develop` → `main` では `--delete-branch` を付けない。
- 複数の `feature` に依存関係がある場合は、下位から順にマージし、後続ブランチは `develop` を取り込んでから進める。
- 後続の PR が土台の `feature` ブランチをマージ先にしている場合は、土台をマージする前に後続の PR のマージ先を `develop` に変える（`gh pr edit <PR> --base develop`）。土台のブランチを削除すると、後続の PR が自動で閉じるため。

## 1. feature ブランチの作成

```bash
set -euo pipefail
REPO=bobtabo/cloop
NUM=59   # 必須: 対応する Issue 番号に置き換える

gh issue view "$NUM" --repo "$REPO" --json title --jq .title   # Issue の存在確認（無ければここで停止）
git checkout develop
git pull --ff-only origin develop
git checkout -b "feature/issue-${NUM}"
```

`git pull` は `--ff-only`（ローカルとリモートが分岐している場合は自動マージせず停止する）。

## 2. PR の作成

| 流れ | base | head |
| --- | --- | --- |
| 通常の作業 | `develop` | `feature/issue-<N>` |
| main への反映 | `main` | `develop` |

タイトル・本文の書式と `gh pr create` の実行例は issue-and-pr-workflow Skill「3. PR」を参照。

## 3. レビュー監視・対応（CI / AI レビュー）

PR を作ったら、CI と AI レビューが収束するまで監視する（Issue #10「PR 規約」5〜7）。

### AI レビューの担当

AI レビューは cubic（`cubic-dev-ai[bot]`、Issue #65）が主担当。
cubic がレビューの上限に達している間は、Codex（`chatgpt-codex-connector[bot]`）が担当する。
**担当は、その PR に最初にレビューした AI で決める**（PR を作ると、有効な方が自動でレビューする）。
Codex は指摘が無いと、PR レビューを残さずに 👍 のリアクションだけを付けることがあるため、
担当はレビュー・サマリのコメント・リアクション・cubic のチェックを合わせて判断する（下のコマンド）。

| | cubic | Codex |
| --- | --- | --- |
| bot | `cubic-dev-ai[bot]` | `chatgpt-codex-connector[bot]` |
| 初回のレビュー | PR の作成時に自動 | PR の作成時に自動（走らないこともある。そのときは `@codex review` とコメントする） |
| push 後の再レビュー | 自動。走らなければ `@cubic-dev-ai review this PR` | **自動では走らない。push のたびに `@codex review` とコメントする** |
| レビュー中の表示 | `cubic · AI code reviewer` のチェックが pending | 頼んだコメントに 👀 のリアクション |
| レビューの結果 | PR レビュー（サマリ）とインラインコメント。`P0`〜`P3` | PR レビューとインラインコメント（`P1`〜`P3`）、サマリのコメントの `codex-review-state` |
| 指摘が無いとき | 指摘なしのレビュー | 指摘の無いレビュー、または 👍 のリアクション |

```bash
set -euo pipefail
REPO=bobtabo/cloop
BRANCH=feature/issue-59   # 必須: 対象ブランチに置き換える
PR=$(gh pr list --repo "$REPO" --head "$BRANCH" --state open --json number --jq '.[0].number')

CUBIC='cubic-dev-ai[bot]'
CODEX='chatgpt-codex-connector[bot]'

# cubic：PR レビュー、または skipping 以外の cubic のチェック（skipping は cubic が止まっていることを表す）
CUBIC_REVIEWS=$(gh api "repos/${REPO}/pulls/${PR}/reviews" --paginate --slurp \
  | jq --arg b "$CUBIC" '[.[][] | select(.user.login==$b)] | length')
# gh pr checks はチェックが pending だと終了コード 8 を返すため、チェックの API から直接取る
HEAD_SHA=$(gh pr view "$PR" --repo "$REPO" --json headRefOid --jq .headRefOid)
CUBIC_CHECK=$(gh api "repos/${REPO}/commits/${HEAD_SHA}/check-runs" --paginate --slurp \
  | jq -r '[.[].check_runs[] | select(.name | startswith("cubic"))] | first
           | if . == null then "none"
             elif .status != "completed" then "pending"
             elif (.conclusion == "neutral" or .conclusion == "skipped") then "skipping"
             else .conclusion end')

# Codex：PR レビュー、サマリのコメント、PR の本文やコメントへのリアクション
CODEX_REVIEWS=$(gh api "repos/${REPO}/pulls/${PR}/reviews" --paginate --slurp \
  | jq --arg b "$CODEX" '[.[][] | select(.user.login==$b)] | length')
CODEX_COMMENTS=$(gh api "repos/${REPO}/issues/${PR}/comments" --paginate --slurp \
  | jq --arg b "$CODEX" '[.[][] | select(.user.login==$b)] | length')
CODEX_REACTIONS=$( { gh api "repos/${REPO}/issues/${PR}/reactions" --paginate --slurp
  gh api "repos/${REPO}/issues/${PR}/comments" --paginate --slurp \
    | jq -r '.[][] | select(.body | test("^@codex review")) | .id' \
    | while read -r id; do gh api "repos/${REPO}/issues/comments/${id}/reactions" --paginate --slurp; done
} | jq -s --arg b "$CODEX" '[.[][][] | select(.user.login==$b)] | length')

echo "cubic: reviews=${CUBIC_REVIEWS} check=${CUBIC_CHECK}"
echo "codex: reviews=${CODEX_REVIEWS} comments=${CODEX_COMMENTS} reactions=${CODEX_REACTIONS}"
```

結果の読み方:

| 結果 | 担当 |
| --- | --- |
| cubic のレビューがある、またはチェックが `none`・`skipping` 以外（`pending`・`success`・`failure` など） | cubic |
| Codex のレビュー・コメント・リアクションのどれかがある | Codex |
| どちらも無く、cubic のチェックが `skipping` | Codex（cubic が止まっている）。`@codex review` とコメントして頼む |
| どちらも無く、cubic のチェックも無い（`none`） | まだ決まらない。しばらく待ってから調べ直す |

人のレビュアーの承認を待つ・催促するのは対象外。

CI は `.github/workflows/ci.yml`（設計は Issue #56）。変更されたパスに応じてジョブを選び、結果を `ci-success` にまとめる。
API 仕様の検証は `.github/workflows/api-spec.yml`。ジョブの中身は変わりうるため、判断の前に実際の `.github/workflows/` を読む。

以下の各ブロックは独立したシェルとして実行する前提で自己完結させている。
PR 番号はハードコードせず、毎回ブランチ名から解決する。

### 3.1 CI 待ち

`gh pr checks --watch` で、すべてのチェックが完了するまで待つ。
`gh pr checks` はチェックごとに最新の実行結果だけを表示するため、再実行前の古い失敗は拾わない。
Bash ツールの `run_in_background: true` で実行し、フォアグラウンドをブロックしない。

```bash
set -euo pipefail
REPO=bobtabo/cloop
BRANCH=feature/issue-59   # 必須: 対象ブランチに置き換える
PR=$(gh pr list --repo "$REPO" --head "$BRANCH" --state open --json number --jq '.[0].number')

# 失敗が 1 件でもあれば終了コード 1 で止まる。すべて成功（または skipped）なら 0
gh pr checks "$PR" --repo "$REPO" --watch --fail-fast --interval 15
```

- 結果が `pass` / `skipping` 以外のチェックは失敗として扱い、ログを確認する（`gh run view <run-id> --log-failed`）。
- チェックが 1 件も無い場合（CI の対象外の変更など）は `no checks reported` と表示される。`.github/workflows/` を確認し、CI の対象外であることを報告する。

### 3.2 AI レビューの未返信指摘を抽出する

cubic のレビュー中は `cubic · AI code reviewer` のチェックが pending になるため、3.1 の CI 待ちでレビュー完了も待てる。
Codex のレビューはチェックに出ないため、3.4 の `codex-review-state` で完了を確かめる。

「未返信」とは、担当の bot のトップレベルのインラインコメントのうち、bot 以外からの返信が付いていないもの。

```bash
set -euo pipefail
REPO=bobtabo/cloop
BRANCH=feature/issue-59   # 必須: 対象ブランチに置き換える
BOT='cubic-dev-ai[bot]'   # 必須: 担当の bot。Codex なら 'chatgpt-codex-connector[bot]'
PR=$(gh pr list --repo "$REPO" --head "$BRANCH" --state open --json number --jq '.[0].number')

# インラインのレビューコメント（未返信の ID を出力）
TOP=$(gh api "repos/${REPO}/pulls/${PR}/comments" --paginate \
  --jq ".[] | select(.user.login==\"${BOT}\" and .in_reply_to_id==null) | .id" | sort -u)
REPLIED=$(gh api "repos/${REPO}/pulls/${PR}/comments" --paginate \
  --jq ".[] | select(.in_reply_to_id != null and .user.login!=\"${BOT}\") | .in_reply_to_id" | sort -u)
comm -23 <(printf '%s\n' "$TOP") <(printf '%s\n' "$REPLIED")

# 担当の bot の最新のレビュー（過去のレビューのサマリは判定に使わない）
gh api "repos/${REPO}/pulls/${PR}/reviews" --paginate --slurp \
  | jq -r --arg bot "$BOT" '[.[][] | select(.user.login==$bot)] | last
           | if . == null then "NO_REVIEW" else "LATEST \(.submitted_at) \(.commit_id[0:7]) \(.html_url)" end'
```

個別コメントの本文確認:

```bash
set -euo pipefail
COMMENT_ID=1234567   # 必須: 3.2 で抽出した ID
gh api "repos/bobtabo/cloop/pulls/comments/${COMMENT_ID}" --jq '"\(.path):\(.line)\n\(.body)"'
```

### 3.3 指摘への対応と返信

未返信の指摘ごとに:

1. 指摘内容を現在のコードと照らして検証する。切り分け基準は pr-review-checklist Skill「3. 指摘の切り分け」を参照。
2. 妥当な指摘は修正する。対応済み・的外れ・スコープ外なら修正せず、理由を添えて返信する。
   修正は `feature` ブランチに確認なしでコミット・push してよい。行ったことは報告する。
   スコープ外の不具合を見つけた場合は勝手に直さず、別 Issue 化を提案してユーザーの判断を待つ。
3. コメント ID ごとに返信する。

```bash
set -euo pipefail
REPO=bobtabo/cloop
BRANCH=feature/issue-59   # 必須: 置き換える
PR=$(gh pr list --repo "$REPO" --head "$BRANCH" --state open --json number --jq '.[0].number')
COMMENT_ID=1234567                          # 必須: 3.2 で抽出した未返信コメント ID
COMMIT_SHA=$(git rev-parse --short HEAD)
FIX_SUMMARY="何をどう直したかを記述する"    # プレースホルダーのまま送信しない

gh api "repos/${REPO}/pulls/${PR}/comments/${COMMENT_ID}/replies" \
  -f body="対応しました（${COMMIT_SHA}）。${FIX_SUMMARY}"
```

### 3.4 再レビューと収束の判定

再レビューの頼み方は担当で違う。

- **cubic**：push 後に再レビューが走らない（`cubic · AI code reviewer` のチェックが最後のコミットに付かない）場合だけ、再トリガーする。
- **Codex**：push 後に自動では再レビューしない。**修正を push するたびに**、再トリガーする。

```bash
set -euo pipefail
REPO=bobtabo/cloop
BRANCH=feature/issue-59   # 必須: 置き換える
PR=$(gh pr list --repo "$REPO" --head "$BRANCH" --state open --json number --jq '.[0].number')
gh pr comment "$PR" --repo "$REPO" --body "@cubic-dev-ai review this PR"   # cubic
gh pr comment "$PR" --repo "$REPO" --body "@codex review"                  # Codex（どちらか一方だけ実行する）
```

Codex のレビューの状態は、サマリのコメントの `codex-review-state` で確かめる。
`commit_sha` が最後に push したコミットで、`status` が `completed` になったらレビューが終わっている。
`has_unresolved_findings` が `true` なら、未解決の指摘が残っている。
指摘が無いときは、サマリが更新されず、頼んだコメントに 👍 のリアクションだけが付くこともある。

```bash
set -euo pipefail
REPO=bobtabo/cloop
BRANCH=feature/issue-59   # 必須: 置き換える
PR=$(gh pr list --repo "$REPO" --head "$BRANCH" --state open --json number --jq '.[0].number')

# Codex のサマリの状態（commit_sha・status・has_unresolved_findings）
gh api "repos/${REPO}/issues/${PR}/comments" --paginate --slurp \
  | jq -r '[.[][] | select(.user.login=="chatgpt-codex-connector[bot]") | .body
            | capture("codex-review-state:v1 (?<s>\\{.*?\\}) -->"; "s").s | fromjson | .code_review]
           | last // "NO_SUMMARY"'

# @codex review のコメントへのリアクション（👀 はレビュー中、👍 は指摘なし）
gh api "repos/${REPO}/issues/${PR}/comments" --paginate --slurp \
  | jq -r '[.[][] | select(.body | test("^@codex review"))] | last | .id // empty' \
  | xargs -I{} gh api "repos/${REPO}/issues/comments/{}/reactions" \
      --jq '.[] | select(.user.login=="chatgpt-codex-connector[bot]") | .content'
```

収束の判定は次の**すべて**を満たすこと。

- 担当の bot の最新のレビューが、最後に push したコミットに対するものである（レビューの投稿前に判定しない）
  - cubic：3.2 の `LATEST` のコミット
  - Codex：`codex-review-state` の `commit_sha` が最後のコミットで、`status: completed`・`has_unresolved_findings: false`。または、最後の push の後の `@codex review` に 👍 が付いている
- 3.2 の未返信コメントが 0 件で、以前の指摘も含めて未解決の重大な指摘が無い
- CI がすべて成功している（3.1）
- `gh pr view <PR> --json mergeable,mergeStateStatus` が `MERGEABLE` / `CLEAN`（`UNKNOWN` は計算中なので再取得する）

5 ラウンド前後で収束しない場合は打ち切り、未解決点を添えてユーザーに判断を仰ぐ。
収束したら、`develop` 向けの PR はマージし、最終状態（CI の結果、対応した指摘の要約、PR のリンク）を報告する。
`main` 向けの PR は AI レビューの対象外のため、CI が実行された場合は成功を確かめ、チェックが無い場合は CI の対象外であることを報告してから、ユーザーにマージの可否を確認する。
マージ後の Issue クローズは issue-and-pr-workflow Skill「4. Issue クローズ」を参照。

## 禁止事項

- `develop` / `main` への直接 push
- PR の承認（Approve）
- ユーザーに確認しない `main` へのマージ
- 収束していない（CI の失敗・未返信の AI レビューの指摘が残る）PR のマージ
- 無許可の破壊的操作（`git reset --hard` / force push / `git branch -D` / `git clean -f`）
- `git add -A` / `git add .` による一括ステージ

## 既知の制約

本 Skill は手順書であり、直接 push を機械的にはブロックしない。
GitHub のブランチ保護（ルールセット）は未設定で、設定時期は人が判断する（Issue #10）。
