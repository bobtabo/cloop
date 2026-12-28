#!/bin/bash
#
# CI（.github/workflows/ci.yml）で、変更されたパスから動かすジョブを決める（#56）。
# 結果は GITHUB_OUTPUT に書く（GITHUB_OUTPUT が無ければ標準出力）。
#
# 使い方: detect-changes.sh <比較元のコミット>
#   比較元が空・すべて 0（新しいブランチ）・見つからない場合は、すべてのジョブを動かす。

set -euo pipefail

BASE="${1:-}"
OUT="${GITHUB_OUTPUT:-/dev/stdout}"

all=false
if [ -z "${BASE}" ] || [[ "${BASE}" =~ ^0+$ ]] || ! git cat-file -e "${BASE}^{commit}" 2> /dev/null; then
    all=true
    files=""
else
    files="$(git diff --name-only "${BASE}" HEAD)"
fi

matches() {
    # here-string で渡す（パイプだと grep -q が早く閉じ、pipefail で一致が失敗に見えることがある）
    [ -n "${files}" ] && grep -qE "$1" <<< "${files}"
}

# 共通パッケージ・ルートの設定・ワークフローの変更は、すべてのジョブを動かす
if matches '^(packages/|package\.json$|pnpm-lock\.yaml$|pnpm-workspace\.yaml$|tsconfig\.base\.json$|eslint\.config\.mjs$|eslint/|tests/eslint/|\.prettierrc\.json$|\.prettierignore$|\.nvmrc$|\.github/workflows/ci\.yml$|\.github/actions/|\.github/scripts/)'; then
    all=true
fi

flag() {
    if [ "${all}" = true ] || matches "$1"; then echo true; else echo false; fi
}

backend="$(flag '^apps/backend/')"
frontend="$(flag '^apps/frontend/')"
mobile="$(flag '^apps/mobile/')"
api_spec="$(flag '^docs/api-spec/')"
dbml="$(flag '^docs/database/')"

apps=()
[ "${backend}" = true ] && apps+=('"backend"')
[ "${frontend}" = true ] && apps+=('"frontend"')
[ "${mobile}" = true ] && apps+=('"mobile"')
apps_json="[$(IFS=,; echo "${apps[*]:-}")]"

# 型チェック・単体テストの対象は、アプリに共通パッケージ（packages/ の下のすべて）を加えたもの。
# 共通パッケージの変更はすべてのジョブを動かすため、all のときだけ加える。
# パッケージ名は @cloop/<ディレクトリ名> とする
targets=(${apps[@]+"${apps[@]}"})
if [ "${all}" = true ]; then
    for manifest in packages/*/package.json; do
        [ -f "${manifest}" ] || continue
        package="$(basename "$(dirname "${manifest}")")"
        targets+=("\"${package}\"")
    done
fi
targets_json="[$(IFS=,; echo "${targets[*]:-}")]"

{
    echo "all=${all}"
    echo "backend=${backend}"
    echo "frontend=${frontend}"
    echo "mobile=${mobile}"
    # 結合テスト：バックエンド・共通パッケージ・DBML
    echo "integration=$([ "${backend}" = true ] || [ "${dbml}" = true ] && echo true || echo false)"
    # E2E テスト：Web アプリ・共通パッケージ・API 仕様
    echo "e2e=$([ "${frontend}" = true ] || [ "${api_spec}" = true ] && echo true || echo false)"
    # 生成物・区分値の整合：API 仕様・DBML・共通パッケージ
    echo "generated=$([ "${all}" = true ] || [ "${api_spec}" = true ] || [ "${dbml}" = true ] && echo true || echo false)"
    echo "apps=${apps_json}"
    echo "targets=${targets_json}"
} >> "${OUT}"
