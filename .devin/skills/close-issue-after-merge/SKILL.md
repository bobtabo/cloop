---
name: close-issue-after-merge
description: >-
  cloop の PR を develop にマージした後に、対応内容を Issue に記録して Issue をクローズする手順。
  「Issue をクローズして」「マージしたので後処理して」等の指示、または担当した PR のマージを確認したときに使う。
---

# close-issue-after-merge

PR を `develop` にマージした後に（handle-pr-feedback「4. 報告してマージする」）、実装担当 AI が Issue に対応内容を記録してクローズする手順（Issue #10「PR 規約」9、#11 開発フロー 5）。

> `.claude/skills/` は Claude Code 用の Skill。Devin は `.devin/skills/` の Skill に従う。

## 前提を確認する

- PR が **マージ済み** であることを確認する。クローズされただけ（マージされていない）の場合は Issue をクローズしない。
- マージ先が `develop` であることを確認する。

```bash
PR=1   # 対象 PR 番号に置き換える
gh pr view "$PR" --repo bobtabo/cloop --json state,mergedAt,baseRefName,url
```

## 手順

順序を守る（チェックリスト更新 → コメント → クローズ）。

### 1. Issue 本文のチェックリストを更新する

- 実際に対応した項目だけ `- [ ]` を `- [x]` にする。
- 未対応の項目は `- [ ]` のまま残す。一括置換はしない（未対応の項目まで `[x]` になるため）。

```bash
set -euo pipefail
NUM=59   # 対象 Issue 番号に置き換える（他の Issue を誤って編集しないよう先に確認する）
BODY_FILE=$(mktemp)   # 実行ごとに別ファイルにし、他の Issue の本文と混ざらないようにする
gh issue view "$NUM" --repo bobtabo/cloop --json body --jq .body > "$BODY_FILE"
# 取得に失敗した・空の本文で Issue を上書きしないよう、編集前に確認する
test -s "$BODY_FILE" || { echo "Issue 本文の取得に失敗したか、本文が空です" >&2; exit 1; }
# "$BODY_FILE" を項目ごとに確認して編集する
gh issue edit "$NUM" --repo bobtabo/cloop --body-file "$BODY_FILE"
```

### 2. 対応内容をコメントする

含める内容:

- 実施内容の要約（箇条書き）
- マージされた PR のリンク
- 未対応の項目があれば、その理由と今後の扱い
- 作業中に見つけたスコープ外の不具合など、特記事項

```markdown
## 対応内容

- （実施内容）

マージ済み PR: https://github.com/bobtabo/cloop/pull/<番号>

## 未対応・特記事項

- （なければ「なし」）
```

### 3. クローズする

- PR がマージされたら、ユーザーに確認せずにクローズしてよい。
- 未対応の項目が残っていてもクローズしてよい。その場合は、手順 2 のコメントに未対応の項目と今後の扱い（別 Issue で対応する等）を必ず書く。

```bash
NUM=59   # 対象 Issue 番号に置き換える（クローズ前に、マージ済み PR の Issue であることを確認する）
gh issue close "$NUM" --repo bobtabo/cloop
```

## やってはいけないこと

- マージされていない PR の Issue をクローズする
- 実態と合わないチェックリスト更新
- 対応内容のコメントを残さずにクローズする
