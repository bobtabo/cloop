#!/bin/bash
#
# ローカルの認可サーバー（authorization）の API Gateway の ID を、認可サーバーの LocalStack から取り、
# apps/backend/.env の AUTH_SERVER_URL に書き込む（authorization-showcase の scripts/setup-local-env.sh と同じ方法）。
#
# 使い方: infra/docker/bin/setup-auth-server-url.sh [--profile <profile>] [--endpoint <url>]
#   --profile  : AWS CLI のプロファイル（既定: localstack）
#   --endpoint : 認可サーバーの LocalStack（既定: http://localhost:4566）
#
# 認可サーバーを作り直すと ID が変わるため、そのたびに実行し、docker-local.sh deploy で Lambda に反映する。

set -euo pipefail

PROFILE="localstack"
ENDPOINT="http://localhost:4566"
while [ $# -gt 0 ]; do
    case "$1" in
        --profile) PROFILE="${2:?--profile に値を指定してください}"; shift 2 ;;
        --endpoint) ENDPOINT="${2:?--endpoint に値を指定してください}"; shift 2 ;;
        *)
            echo "❌ 不明な引数です: $1" >&2
            echo "   使い方: $0 [--profile <profile>] [--endpoint <url>]" >&2
            exit 1
            ;;
    esac
done

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../../.." && pwd)"
ENV_FILE="${ROOT_DIR}/apps/backend/.env"

if ! command -v aws > /dev/null 2>&1; then
    echo "❌ aws（AWS CLI）が見つかりません。" >&2
    exit 1
fi
if [ ! -f "${ENV_FILE}" ]; then
    echo "❌ ${ENV_FILE} がありません。先に infra/docker/bin/docker-local.sh env を実行してください。" >&2
    exit 1
fi

echo "🔍 認可サーバーの LocalStack（${ENDPOINT}）から API Gateway の ID を取っています..."
API_ID="$(aws --profile "${PROFILE}" --endpoint-url "${ENDPOINT}" apigateway get-rest-apis \
    --query 'items[0].id' --output text 2> /dev/null || true)"

if [ -z "${API_ID}" ] || [ "${API_ID}" = "None" ]; then
    echo "❌ API Gateway の ID を取れませんでした。認可サーバーの LocalStack が起動し、リソースが作られているか確認してください。" >&2
    exit 1
fi

URL="${ENDPOINT}/restapis/${API_ID}/local/_user_request_"
TMP="$(mktemp)"
if grep -qE '^AUTH_SERVER_URL=' "${ENV_FILE}"; then
    # AUTH_SERVER_URL の行だけを置き換え、ほかの行は変えない
    awk -v url="${URL}" '/^AUTH_SERVER_URL=/ { print "AUTH_SERVER_URL=" url; next } { print }' "${ENV_FILE}" > "${TMP}"
else
    cat "${ENV_FILE}" > "${TMP}"
    printf 'AUTH_SERVER_URL=%s\n' "${URL}" >> "${TMP}"
fi
cat "${TMP}" > "${ENV_FILE}"
rm -f "${TMP}"

echo "✅ AUTH_SERVER_URL=${URL}"
echo "   LocalStack の Lambda に反映するには infra/docker/bin/docker-local.sh deploy を実行してください。"
