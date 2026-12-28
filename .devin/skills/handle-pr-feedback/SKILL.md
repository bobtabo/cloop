---
name: handle-pr-feedback
description: >-
  cloop の PR を作成した後、CI の結果を監視して失敗に対応し、AI レビュー（cubic・Codex）・Claude Code・人のレビュー指摘に対応する手順。
  「CI を確認して」「レビュー指摘に対応して」等の指示、および implement-issue で PR を作成した後に使う。
---

# handle-pr-feedback

PR 作成後、CI とレビューが収束するまで対応する手順（Issue #10「PR 規約」5〜8、#11 開発フロー）。

> `.claude/skills/` は Claude Code 用の Skill。Devin は `.devin/skills/` の Skill に従う。

## 大前提

- AI は PR を承認（Approve）しない。収束したら、ユーザーに確認せずに `develop` へマージする（#10・#11）。
- マージするのは `develop` 向けの PR だけとする。`main` への PR の作成・マージは行わない。
- 人のレビュアーの承認を催促しない。

## 1. CI を監視する

- CI は `.github/workflows/ci.yml`（設計は Issue #56）。変更されたパスに応じてジョブを選び、結果を `ci-success` にまとめる。API 仕様の検証は `.github/workflows/api-spec.yml`。ジョブの中身は、実際の `.github/workflows/` を読んで判断する。
- すべてのチェックが完了するまで待つ。`success` / `neutral` / `skipped` 以外の結果は失敗として扱う。
- チェックが 1 件も無い場合は `no checks reported` と表示される。`.github/workflows/` を確認し、この PR に該当するワークフローが無ければ「CI 対象外」として CI の条件は満たしたものとし、その旨を報告に書く。

```bash
PR=1   # 対象 PR 番号に置き換える
# すべてのチェックが完了するまで待つ（pending のまま判断しない）
gh pr checks "$PR" --repo bobtabo/cloop --watch --interval 15
```

失敗した場合:

1. ログを読み、原因を特定する。
2. この PR の変更が原因なら修正してコミット・push する。
3. この PR と無関係な既存の問題、または CI 環境の問題なら、直さずに PR にコメントして人の判断を待つ。

## 2. レビュー指摘に対応する

AI レビューは cubic（`cubic-dev-ai[bot]`）が主担当で、Claude Code も併用する（#11・#65）。
cubic がレビューの上限に達している間は、Codex（`chatgpt-codex-connector[bot]`）が担当する。
担当は、その PR に最初にレビューした AI で決める（PR を作ると、有効な方が自動でレビューする）。

- cubic：PR レビューがある、または `cubic · AI code reviewer` のチェックが skipping 以外。
- Codex：PR レビュー、サマリのコメント（`codex-review-state`）、PR や `@codex review` のコメントへのリアクションのどれかがある。Codex は指摘が無いと、PR レビューを残さずに 👍 だけを付けることがある。
- どちらも無く、cubic のチェックが skipping（cubic が止まっている）なら、Codex が担当。PR に `@codex review` とコメントして頼む（Codex は作成時の自動レビューが走らないこともある）。
cubic の指摘には `P0`〜`P3`、Codex の指摘には `P1`〜`P3` の重要度が付く。人のレビュー指摘も同じ手順で扱う。

実装の決まり（ファイルの分け方・TSDoc など）への指摘は、ルートの `AGENTS.md` と照らして判断する（coding-rules Skill）。

指摘ごとに次のどれかを判断する。

| 判定 | 条件 | 対応 |
| --- | --- | --- |
| この PR の問題 | 指摘箇所が本 PR の差分に含まれ、挙動・設計に問題がある。または、本 PR が追加した入力・呼び出し経路によって、変更していない処理で問題が起きる | 修正してコミット・push し、返信する |
| 既存の問題 | 本 PR が無くても、`develop` で同じ経路・同じ入力から同じ問題が起きる | この PR では直さない。別 Issue 化を提案して返信する |
| 指摘が的外れ | 実際のコード・仕様と合っていない | 修正せず、根拠を添えて返信する |
| スコープ外 | Issue で対象外と明記済み、または別 Issue で扱う範囲 | 修正せず、その旨を返信する |

- **すべての指摘に返信する**。修正した場合はコミットと修正内容を、修正しない場合は理由を書く（#10「PR 規約」6）。
- 指摘に従うと Issue の要件・設計から外れる場合は、修正せずに人の判断を求める。
- 【必須】と【提案】が区別されている指摘は、【必須】を優先する。【提案】に対応しない場合も理由を返信する。

## 3. 再確認する

修正した後は、必要なテストと CI を再実行する（#10「PR 規約」7）。
再レビューの頼み方は担当で違う。

- **cubic**：push のたびに自動で再レビューする。走らない場合は、PR に `@cubic-dev-ai review this PR` とコメントする。
- **Codex**：push 後に自動では再レビューしない。**修正を push するたびに**、PR に `@codex review` とコメントする。
  - レビューの状態は、Codex のサマリのコメントの `codex-review-state` で確かめる。`commit_sha` が最後に push したコミットで、`status` が `completed` ならレビューが終わっている。`has_unresolved_findings` が `true` なら未解決の指摘が残っている。
  - 指摘が無いときは、`@codex review` のコメントに 👍 のリアクションだけが付くこともある（👀 はレビュー中）。

次のすべてを満たしたら収束とする。

- CI がすべて成功している（CI 対象外の場合は、その旨を報告している）。
- 未返信のレビュー指摘が無い。
- 最後の push を対象にした再レビューが完了しており、未解決の【必須】の指摘が無い（以前の指摘も含む）。
- PR がマージ可能な状態（コンフリクトが無い）である。

`develop` とコンフリクトした場合は、`develop` を取り込んで解消する（force push はしない）。

5 ラウンド前後で収束しない場合は打ち切り、未解決の点をまとめて人の判断を求める。

## 4. 報告してマージする

収束したら、PR に次をコメントする。

- CI の結果
- 対応した指摘と、対応しなかった指摘（理由つき）の要約
- 人に確認してほしい点（あれば）

そのうえで `develop` へマージし、マージ元の `feature` ブランチを削除する。

```bash
PR=1   # 対象 PR 番号に置き換える
# マージ先が develop であることを確かめてからマージする
[ "$(gh pr view "$PR" --repo bobtabo/cloop --json baseRefName --jq .baseRefName)" = "develop" ] || { echo "develop 向けの PR ではありません" >&2; exit 1; }
gh pr merge "$PR" --repo bobtabo/cloop --merge --delete-branch
```

- 後続の PR がこの PR の `feature` ブランチをマージ先にしている場合は、マージする前に後続の PR のマージ先を `develop` に変える（`gh pr edit <後続の PR> --base develop`）。ブランチを削除すると、後続の PR が自動で閉じるため。
- 「人に確認してほしい点」が設計の判断に関わる（基本設計に影響する）場合は、マージせずに人の判断を待つ。

マージ後の作業は close-issue-after-merge を使う。

## やってはいけないこと

- PR の承認（Approve）
- 収束していない PR のマージ、`develop` 以外へのマージ
- 指摘に返信せずに放置する
- テストを通すためにテスト自体を書き換える
- スコープ外の不具合をこの PR で直す
- force push
