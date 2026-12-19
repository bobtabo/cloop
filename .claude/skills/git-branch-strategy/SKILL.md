---
name: git-branch-strategy
description: >-
  cloop のブランチ運用（main > develop > feature/issue-N。一段上のブランチへ PR でマージ）に沿って
  ブランチを切る・PR を作る・PR 後の CI 待ちと CodeRabbit 指摘対応を行う際に使う。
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
- Issue 番号を含まないブランチ名（`feature/add-skill` 等）は作らない。Issue が無い場合は先に Issue を作る。
- 作業完了後の `feature` ブランチは削除を基本とする。

## マージの担当

- **AI は PR の承認・マージを行わない**。`feature` → `develop`、`develop` → `main` のどちらも人がマージする。
- `develop` → `main` の PR 作成も、ユーザーの明示的な指示があるときだけ行う（反映のタイミングは人が判断する）。
- 複数の `feature` に依存関係がある場合は、下位から順にマージしてもらい、後続ブランチは `develop` を取り込んでから進める。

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
| main への反映（指示があるときだけ） | `main` | `develop` |

タイトル・本文の書式と `gh pr create` の実行例は issue-and-pr-workflow Skill「3. PR」を参照。

## 3. レビュー監視・対応（CI / CodeRabbit）

PR を作ったら、CI と CodeRabbit のレビューが収束するまで監視する（Issue #10「PR 規約」5〜7）。
人のレビュアーの承認を待つ・催促するのは対象外。

CI の構成は Issue #56 で設計中のため、ワークフロー名やトリガー条件はここで固定しない。
実際の `.github/workflows/` を読んでから判断する。

以下の各ブロックは独立したシェルとして実行する前提で自己完結させている。
PR 番号はハードコードせず、毎回ブランチ名から解決する。

### 3.1 CI 待ち

固定の `sleep` でフォアグラウンドをブロックしない。Bash ツールの `run_in_background: true` で実行し、完了を待つ。
すべてのチェックの状態を集約し、許容外の `conclusion` が 1 件でもあれば停止する。

```bash
set -euo pipefail
REPO=bobtabo/cloop
BRANCH=feature/issue-59   # 必須: 対象ブランチに置き換える
PR=$(gh pr list --repo "$REPO" --head "$BRANCH" --state open --json number --jq '.[0].number')
SHA=$(gh api "repos/${REPO}/pulls/${PR}" --jq .head.sha)

for i in $(seq 1 40); do
  # name ごとに started_at が最新の 1 件だけを見る（再実行前の古い失敗を拾わないため）
  RESULT=$(gh api "repos/${REPO}/commits/${SHA}/check-runs?per_page=100" --paginate --slurp \
    | jq -r '[.[].check_runs[]] | group_by(.name) | map(max_by(.started_at))
             | .[] | "\(.name)\t\(.status)\t\(.conclusion // "-")"') \
    || { echo "check-runs の取得に失敗しました" >&2; exit 1; }
  # 許容する conclusion は success / neutral / skipped のみ（許可リスト方式）
  if printf '%s\n' "$RESULT" \
    | awk -F'\t' '$2 == "completed" && $3 !~ /^(success|neutral|skipped)$/ {f=1} END {exit !f}'; then
    echo "CI が失敗しました:"; printf '%s\n' "$RESULT"; exit 1
  fi
  if [ -n "$RESULT" ] && printf '%s\n' "$RESULT" | awk -F'\t' '$2 != "completed" {exit 1}'; then
    echo "全チェック完了:"; printf '%s\n' "$RESULT"; break
  fi
  echo "[$i] 実行中"; printf '%s\n' "$RESULT"
  if [ "$i" -eq 40 ]; then echo "タイムアウト: CI が完了しませんでした" >&2; exit 1; fi
  sleep 15
done
```

チェックが 1 件も無い場合（CI 未整備のパスのみの変更など）は、`RESULT` が空のままタイムアウトする。
その場合は `.github/workflows/` を確認し、CI 対象外であることを報告する。

### 3.2 CodeRabbit の未返信指摘を抽出する

「未返信」とは `coderabbitai[bot]` のトップレベルのコメントのうち、bot 以外からの返信が付いていないもの。

```bash
set -euo pipefail
REPO=bobtabo/cloop
BRANCH=feature/issue-59   # 必須: 対象ブランチに置き換える
PR=$(gh pr list --repo "$REPO" --head "$BRANCH" --state open --json number --jq '.[0].number')

# インラインのレビューコメント（未返信の ID を出力）
TOP=$(gh api "repos/${REPO}/pulls/${PR}/comments" --paginate \
  --jq '.[] | select(.user.login=="coderabbitai[bot]" and .in_reply_to_id==null) | .id' | sort -u)
REPLIED=$(gh api "repos/${REPO}/pulls/${PR}/comments" --paginate \
  --jq '.[] | select(.in_reply_to_id != null and .user.login!="coderabbitai[bot]") | .in_reply_to_id' | sort -u)
comm -23 <(printf '%s\n' "$TOP") <(printf '%s\n' "$REPLIED")

# 対応が必要な指摘を含むレビューサマリ
gh api "repos/${REPO}/pulls/${PR}/reviews" --paginate \
  --jq '.[] | select(.user.login=="coderabbitai[bot]")
        | select(.body | test("Actionable comments posted: [1-9]"))
        | "ACTIONABLE \(.submitted_at) \(.html_url)"'

# レート制限でレビューが実行されていない印（指摘 0 件と混同しない）
gh api "repos/${REPO}/issues/${PR}/comments" --paginate \
  --jq '.[] | select(.user.login=="coderabbitai[bot]")
        | select(.body | test("rate limited|Review limit reached"))
        | "NOT_REVIEWED \(.created_at) \(.html_url)"'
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
2. 妥当な指摘は修正してコミット・push する。対応済み・的外れ・スコープ外なら修正せず、理由を添えて返信する。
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

短時間に複数のコミットを積むと、push だけでは CodeRabbit の再レビューが走らないことがある。その場合は再トリガーする。

```bash
set -euo pipefail
REPO=bobtabo/cloop
BRANCH=feature/issue-59   # 必須: 置き換える
PR=$(gh pr list --repo "$REPO" --head "$BRANCH" --state open --json number --jq '.[0].number')
gh pr comment "$PR" --repo "$REPO" --body "@coderabbitai review"
```

収束の判定は次の**すべて**を満たすこと。

- 再トリガー後に CodeRabbit の新しいレビュー（インライン指摘またはサマリ）が投稿されている（投稿前に判定しない）
- 3.2 の未返信コメントが 0 件で、`ACTIONABLE` のサマリが残っていない
- CI がすべて成功している（3.1）
- `gh pr view <PR> --json mergeable,mergeStateStatus` が `MERGEABLE` / `CLEAN`（`UNKNOWN` は計算中なので再取得する）

5 ラウンド前後で収束しない場合は打ち切り、未解決点を添えてユーザーに判断を仰ぐ。
収束したら、最終状態（CI の結果、対応した指摘の要約、PR のリンク）を報告して人のマージを待つ。
マージ後の Issue クローズは issue-and-pr-workflow Skill「4. Issue クローズ」を参照。

## 禁止事項

- `develop` / `main` への直接 push
- PR の承認・マージ
- 指示のない `develop` → `main` の PR 作成
- 無許可の破壊的操作（`git reset --hard` / force push / `git branch -D` / `git clean -f`）
- `git add -A` / `git add .` による一括ステージ

## 既知の制約

本 Skill は手順書であり、直接 push を機械的にはブロックしない。
GitHub のブランチ保護（ルールセット）は未設定で、設定時期は人が判断する（Issue #10）。
