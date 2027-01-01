<p align="center">
<a href="https://www.docker.com/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/docker/docker-original.svg" height="72" alt="Docker"></a>
&nbsp;&nbsp;
<a href="https://www.mysql.com/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mysql/mysql-original.svg" height="72" alt="MySQL"></a>
&nbsp;&nbsp;
<a href="https://valkey.io/" target="_blank"><img src="https://avatars.githubusercontent.com/u/164458127?s=200&v=4" height="72" alt="Valkey"></a>
&nbsp;&nbsp;
<a href="https://localstack.cloud/" target="_blank"><img src="https://avatars.githubusercontent.com/u/28732122?s=200&v=4" height="72" alt="LocalStack"></a>
</p>

<p align="center">
<a href="https://www.docker.com/"><img src="https://img.shields.io/badge/Docker-latest-2496ED?logo=docker&logoColor=white" alt="Docker latest"></a>
<a href="https://www.mysql.com/"><img src="https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql&logoColor=white" alt="MySQL 8.4"></a>
<a href="https://valkey.io/"><img src="https://img.shields.io/badge/Valkey-9.2-6983FF" alt="Valkey 9.2"></a>
<a href="https://localstack.cloud/"><img src="https://img.shields.io/badge/LocalStack-4.14-4728E3" alt="LocalStack 4.14"></a>
</p>

ローカル開発環境を **Docker Compose** で構築するための定義です。<br/>
MySQL・Valkey・LocalStack（AWS エミュレーター）をコンテナで起動し、LocalStack の上に API Gateway・Lambda・S3・SQS を Terraform（[`infra/terraform/environments/local`](../terraform/README.md)）で作ります。

## :file_folder: ディレクトリ構成

```text
docker/
├── bin/
│   ├── docker-local.sh              # ローカル開発環境の起動・停止・破棄
│   └── setup-auth-server-url.sh     # 認可サーバーの URL を apps/backend/.env に書き込む
└── local/
    ├── docker-compose.yml
    ├── .env.example                 # コンテナの設定（ポート・パスワード）
    └── mysql/
        ├── my.cnf
        └── init/                    # 初回起動時に実行するスクリプト（テスト用のデータベース）
```

## :white_check_mark: 前提

| ツール | 用途 |
|---|---|
| Docker（Docker Desktop） | コンテナの実行 |
| Terraform | LocalStack にリソースを作る |
| Node.js 24・pnpm | Lambda のビルド |
| AWS CLI | 認可サーバーの API Gateway の ID を取る（`pnpm local:auth`） |
| ngrok | スマホの実機から接続する |

コンテナとポートは次のとおりです。認可サーバーのコンテナ（MySQL 3306・Redis 6379・LocalStack 4566）と同時に動かせるよう、ホスト側のポートをずらしています。値は `local/.env` で変えられます。<br/>
ポートはホストの `127.0.0.1` にだけ開き、LAN のほかの端末からは届きません（スマホの実機は ngrok を使います）。

| コンテナ | イメージ | ホストのポート |
|---|---|---|
| `cloop-mysql` | `mysql:8.4` | 3307 |
| `cloop-valkey` | `valkey/valkey:9.2`（ElastiCache が対応する最新のメジャーバージョン。[#23](https://github.com/bobtabo/cloop/issues/23)） | 6380 |
| `cloop-localstack` | `localstack/localstack:4.14.0` | 4567 |

LocalStack は、認証トークンなしで動く最後の版（4.14.0）に固定しています。2026.03 以降のイメージは認証トークンが必要です。

## :whale: コンテナ操作

コマンドはリポジトリのルートで実行します。`pnpm local <コマンド>` は `infra/docker/bin/docker-local.sh <コマンド>` と同じです。

### 事前準備

`.env.example` から `infra/docker/local/.env` と `apps/backend/.env` を作ります（既にあれば上書きしません）。

```bash
pnpm install
pnpm local env
```

### 起動する

コンテナを起動し、Lambda をビルドして、LocalStack に API Gateway・Lambda・S3・SQS を作ります。

```bash
pnpm local up
pnpm local check   # API Gateway → Lambda を通してヘルスチェックを呼ぶ
```

API の URL は `http://localhost:4567/restapis/cloop/local/_user_request_/api` です（API Gateway の ID を `cloop` に固定しています）。

| リソース | 名前 |
|---|---|
| API Gateway（REST） | `cloop-api`（ステージ `local`） |
| Lambda | `cloop-api`（API）、`cloop-worker`（ジョブのワーカー。SQS から受け取る）（Node.js 24） |
| S3 | `cloop-images`（非公開。一時領域 `uploads/` は 1 日で消える） |
| SQS | `cloop-jobs`、デッドレターキュー `cloop-jobs-dlq` |

### Lambda にコードの変更を反映する

Lambda はビルド結果のディレクトリ（API は `apps/backend/dist/lambda`、ワーカーは `apps/backend/dist/worker`）をそのまま読み込みます（LocalStack のホットリロード）。<br/>
ビルドを監視しておけば、ソースを保存するたびに Lambda に反映され、デプロイし直す必要はありません。

```bash
pnpm --filter @cloop/backend dev:lambda
```

環境変数や Terraform の定義を変えたときは、リソースを作り直します。<br/>
Lambda の環境変数は、`apps/backend/.env` の値（`AUTH_SERVER_URL`・`AUTH_CLIENT_*`・`GOOGLE_*`・`LINE_*`・`AMAZON_*`・`SLACK_*`・`RAKUTEN_*`・`YAHOO_CLIENT_ID`・`PRODUCT_SEARCH_TIMEOUT_MS`・`WEB_ORIGINS`・`GEMINI_API_KEY`・`GEMINI_MODEL`・`GEMINI_TIMEOUT_MS`）を `deploy` が渡します。`GEMINI_API_KEY` が無ければ、ワーカーは画像解析の偽物（スタブ）を使います。`SLACK_*` が無ければ、ワーカーは管理サイトの利用申請を Slack に通知せず、ログに出します。<br/>
Terraform の状態のファイル（`terraform.tfstate`。コミットしない）には、渡した API キー・シークレットがそのまま残ります。

```bash
pnpm local deploy
```

### 停止する・再開する

```bash
pnpm local stop    # データは残る
pnpm local start   # LocalStack のリソースを作り直す
pnpm local status  # コンテナの状態と API の URL
```

LocalStack は再起動するとリソースが消えるため、`start` のたびに Terraform で作り直します。S3 の画像・SQS のメッセージも消えます。
LocalStack が動いたままで `up`・`start` を実行したときは、作り直さずに今あるリソースを更新します。

### 破棄する

```bash
pnpm local down
```

## :key: 認可サーバーとの接続

認可サーバー（[authorization](https://github.com/bobtabo/authorization)）は、自分の LocalStack（ホストの 4566）の API Gateway の上で動きます。<br/>
認可サーバーを起動してから、API Gateway の ID を取って `apps/backend/.env` の `AUTH_SERVER_URL` に書き込み、Lambda に反映します。

```bash
pnpm local:auth    # AWS CLI のプロファイル localstack を使う（--profile で変更可）
pnpm local deploy
```

| 動かす場所 | `AUTH_SERVER_URL` |
|---|---|
| ホスト（`pnpm backend`） | `http://localhost:4566/restapis/{api-id}/local/_user_request_` |
| LocalStack の Lambda | `http://host.docker.internal:4566/restapis/{api-id}/local/_user_request_`（`deploy` が置き換える） |

認可サーバーを作り直すと ID が変わるため、そのたびに実行し直します。

ログイン（JWT の発行・検証）には、認可サーバーに cloop をクライアントとして登録して得た、クライアント識別名とアクセストークンも要ります。`apps/backend/.env` の `AUTH_CLIENT_IDENTIFIER`・`AUTH_CLIENT_TOKEN` に書き、`pnpm local deploy` で Lambda に反映します。無ければ、ログインは `503` になります。

## :iphone: スマホの実機から接続する

ngrok で LocalStack（4567）を公開し、ngrok の URL に同じパスを付けて接続します。

```bash
ngrok http 4567
```

API の URL は `https://<ngrok のドメイン>/restapis/cloop/local/_user_request_/api` になります。<br/>
S3 の署名付き URL を ngrok 経由で使う設定（署名に使う URL を ngrok に合わせる）は、アップロードを作る [#131](https://github.com/bobtabo/cloop/issues/131) で追加します。いまは API だけが ngrok 経由で届きます。<br/>
ngrok の URL は公開されるため、使い終わったら止めます。
ngrok の無料プランは、ブラウザからのアクセスに警告ページを挟みます。アプリから API を呼ぶときは、リクエストヘッダー `ngrok-skip-browser-warning` を付けます（スマホアプリは、接続先が ngrok の URL のとき自動で付けます）。<br/>
スマホアプリの接続先の設定（`EXPO_PUBLIC_API_BASE_URL`）は [apps/mobile/README.md](../../apps/mobile/README.md) を参照してください。

## :fire: 注意

- `pnpm local down` は MySQL・Valkey のデータも消します。
- `.env` のパスワードは開発用の値です。ほかの環境で使わないでください。
- MySQL の `mysql/init/` のスクリプトは、データが空のとき（初回起動時・`down` の後）だけ実行されます。テスト用のデータベース `cloop_test` を作り、`MYSQL_USER` に権限を与えます。
