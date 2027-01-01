#!/bin/bash
#
# ローカル開発環境（MySQL・Valkey・LocalStack）を操作する。
#
# 使い方: infra/docker/bin/docker-local.sh {env|up|deploy|stop|start|down|status|check}
#   env    : .env.example から .env を作る（既にあれば上書きしない）
#   up     : コンテナを起動し、LocalStack に API Gateway・Lambda・S3・SQS を作る
#   deploy : Lambda をビルドし直し、LocalStack のリソースを作り直す（設定を変えたとき）
#   stop   : コンテナを停止する（データは残る）
#   start  : 停止したコンテナを再開し、LocalStack のリソースを作り直す
#   down   : コンテナを破棄する（MySQL・Valkey のデータも消える）
#   status : コンテナの状態と API の URL を表示する
#   check  : API Gateway → Lambda を通して API のヘルスチェックを呼び、動作を確かめる
#
# LocalStack は再起動するとリソースが消えるため、start・up のたびに Terraform で作り直す。

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../../.." && pwd)"
DOCKER_DIR="${ROOT_DIR}/infra/docker/local"
TF_DIR="${ROOT_DIR}/infra/terraform/environments/local"
BACKEND_DIR="${ROOT_DIR}/apps/backend"

compose() {
    docker compose --project-directory "${DOCKER_DIR}" -f "${DOCKER_DIR}/docker-compose.yml" "$@"
}

require_env() {
    if [ ! -f "${DOCKER_DIR}/.env" ]; then
        echo "❌ ${DOCKER_DIR}/.env がありません。先に $0 env を実行してください。" >&2
        exit 1
    fi
}

check_tools() {
    local missing=0 tool
    for tool in docker terraform pnpm curl; do
        if ! command -v "${tool}" > /dev/null 2>&1; then
            echo "❌ ${tool} が見つかりません。README の前提を確認してください。" >&2
            missing=1
        fi
    done
    [ "${missing}" -eq 0 ] || exit 1
}

# .env の値を読む（KEY=VALUE 形式。前後の引用符は外す）
read_env() {
    local file="$1" key="$2" value
    [ -f "${file}" ] || return 0
    value="$(grep -E "^${key}=" "${file}" | tail -n 1 | cut -d '=' -f 2-)"
    value="${value%\"}"; value="${value#\"}"
    printf '%s' "${value}"
}

wait_localstack() {
    local port elapsed=0
    port="$(read_env "${DOCKER_DIR}/.env" LOCALSTACK_PORT)"
    echo "⏳ LocalStack の起動を待っています..."
    until curl -sf "http://localhost:${port}/_localstack/health" > /dev/null; do
        if [ "${elapsed}" -ge 120 ]; then
            echo "❌ LocalStack が起動しません。docker logs $(read_env "${DOCKER_DIR}/.env" LOCALSTACK_CONTAINER) を確認してください。" >&2
            exit 1
        fi
        sleep 2
        elapsed=$((elapsed + 2))
    done
}

deploy() {
    local port auth_url web_origins
    port="$(read_env "${DOCKER_DIR}/.env" LOCALSTACK_PORT)"
    # ホストから見た URL（localhost）を、Lambda のコンテナから見た URL（host.docker.internal）に置き換える
    auth_url="$(read_env "${BACKEND_DIR}/.env" AUTH_SERVER_URL)"
    auth_url="${auth_url//localhost/host.docker.internal}"
    auth_url="${auth_url//127.0.0.1/host.docker.internal}"

    echo "📦 Lambda をビルドしています..."
    pnpm --dir "${ROOT_DIR}" --filter @cloop/backend build:lambda

    echo "🏗️  LocalStack にリソースを作っています..."
    export TF_VAR_localstack_endpoint="http://localhost:${port}"
    export TF_VAR_lambda_dist_dir="${BACKEND_DIR}/dist/lambda"
    export TF_VAR_db_name="$(read_env "${DOCKER_DIR}/.env" MYSQL_DATABASE)"
    export TF_VAR_db_user="$(read_env "${DOCKER_DIR}/.env" MYSQL_USER)"
    export TF_VAR_db_password="$(read_env "${DOCKER_DIR}/.env" MYSQL_PASSWORD)"
    export TF_VAR_auth_server_url="${auth_url}"
    # 認証・商品検索の設定（認可サーバーのクライアント・ソーシャルログインのプロバイダー・管理サイトの Google のクライアント・Slack App・楽天市場・Yahoo!ショッピング）。
    # 値の無い名前は渡さない（商品検索のキーが無ければ、API は商品検索の偽物を使う）
    # 秘密情報をコマンドの引数に載せないよう、標準入力で JSON にする
    local name secret_pairs=()
    for name in AUTH_CLIENT_IDENTIFIER AUTH_CLIENT_TOKEN \
        GOOGLE_WEB_CLIENT_ID GOOGLE_WEB_CLIENT_SECRET GOOGLE_IOS_CLIENT_ID GOOGLE_ANDROID_CLIENT_ID \
        LINE_CHANNEL_ID LINE_CHANNEL_SECRET AMAZON_CLIENT_ID AMAZON_CLIENT_SECRET \
        GOOGLE_ADMIN_CLIENT_ID GOOGLE_ADMIN_CLIENT_SECRET SLACK_BOT_TOKEN SLACK_SIGNING_SECRET SLACK_APPROVAL_CHANNEL_ID \
        RAKUTEN_APPLICATION_ID RAKUTEN_ACCESS_KEY RAKUTEN_ORIGIN YAHOO_CLIENT_ID PRODUCT_SEARCH_TIMEOUT_MS; do
        secret_pairs+=("${name}=$(read_env "${BACKEND_DIR}/.env" "${name}")")
    done
    TF_VAR_secret_settings="$(printf '%s\n' "${secret_pairs[@]}" | node -e '
        const settings = {};
        for (const line of require("node:fs").readFileSync(0, "utf8").split("\n")) {
            const index = line.indexOf("=");
            if (index > 0 && line.slice(index + 1) !== "") settings[line.slice(0, index)] = line.slice(index + 1);
        }
        process.stdout.write(JSON.stringify(settings));
    ')"
    export TF_VAR_secret_settings
    web_origins="$(read_env "${BACKEND_DIR}/.env" WEB_ORIGINS)"
    export TF_VAR_web_origins="${web_origins:-http://localhost:3001}"
    # Gemini API（キーが無ければ、ワーカーは画像解析の偽物を使う）
    export TF_VAR_gemini_api_key="$(read_env "${BACKEND_DIR}/.env" GEMINI_API_KEY)"
    export TF_VAR_gemini_model="$(read_env "${BACKEND_DIR}/.env" GEMINI_MODEL)"
    export TF_VAR_gemini_timeout_ms="$(read_env "${BACKEND_DIR}/.env" GEMINI_TIMEOUT_MS)"
    terraform -chdir="${TF_DIR}" init -input=false > /dev/null
    terraform -chdir="${TF_DIR}" apply -input=false -auto-approve
    echo ""
    echo "✅ API: $(terraform -chdir="${TF_DIR}" output -raw api_url)"
}

# LocalStack を作り直したときは、古い Terraform の状態を捨てる
reset_state() {
    rm -f "${TF_DIR}/terraform.tfstate" "${TF_DIR}/terraform.tfstate.backup"
}

# LocalStack のコンテナが動いているか（動いていればリソースが残っている）
localstack_running() {
    [ "$(docker inspect -f '{{.State.Running}}' "$(read_env "${DOCKER_DIR}/.env" LOCALSTACK_CONTAINER)" 2> /dev/null)" = "true" ]
}

# LocalStack を新しく起動したときだけ、古い Terraform の状態を捨てる
# 動いたままのときは状態を残し、今あるリソースを更新する（捨てると、残っているリソースの作成がぶつかる）
reset_state_unless() {
    if [ "$1" = "true" ]; then
        echo "♻️  LocalStack が動いたままのため、今あるリソースを更新します。"
    else
        reset_state
    fi
}

case "${1:-}" in
    env)
        for pair in "${DOCKER_DIR}/.env.example:${DOCKER_DIR}/.env" "${BACKEND_DIR}/.env.example:${BACKEND_DIR}/.env"; do
            src="${pair%%:*}"; dst="${pair#*:}"
            if [ -f "${dst}" ]; then
                echo "⏭️  ${dst} は既にあるため、そのままにします。"
            else
                cp "${src}" "${dst}"
                echo "✅ ${dst} を作りました。"
            fi
        done
        ;;
    up)
        check_tools
        require_env
        running=false
        if localstack_running; then running=true; fi
        compose up -d --wait
        wait_localstack
        reset_state_unless "${running}"
        deploy
        ;;
    deploy)
        check_tools
        require_env
        wait_localstack
        deploy
        ;;
    start)
        check_tools
        require_env
        running=false
        if localstack_running; then running=true; fi
        compose start
        wait_localstack
        reset_state_unless "${running}"
        deploy
        ;;
    stop)
        require_env
        compose stop
        ;;
    down)
        require_env
        compose down --volumes --remove-orphans
        reset_state
        ;;
    status)
        require_env
        compose ps
        if terraform -chdir="${TF_DIR}" output -raw api_url > /dev/null 2>&1; then
            echo ""
            echo "API: $(terraform -chdir="${TF_DIR}" output -raw api_url)"
        fi
        ;;
    check)
        require_env
        url="$(terraform -chdir="${TF_DIR}" output -raw api_url 2> /dev/null || true)"
        if [ -z "${url}" ]; then
            echo "❌ API の URL が分かりません。先に $0 up を実行してください。" >&2
            exit 1
        fi
        if body="$(curl -sf "${url}/health")" && [ "${body}" = '{"status":"ok"}' ]; then
            echo "✅ ${url}/health → ${body}"
        else
            echo "❌ ${url}/health が応答しません。docker logs $(read_env "${DOCKER_DIR}/.env" LOCALSTACK_CONTAINER) を確認してください。" >&2
            exit 1
        fi
        ;;
    *)
        echo "使い方: $0 {env|up|deploy|stop|start|down|status|check}" >&2
        exit 1
        ;;
esac
