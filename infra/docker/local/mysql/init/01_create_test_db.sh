#!/bin/bash
# テスト用のデータベース（#52）を作り、MYSQL_USER に権限を与える。
# 初回起動時（データが空のとき）だけ、MySQL のイメージの初期化処理から実行される。
set -euo pipefail

mysql --protocol=socket -uroot -p"${MYSQL_ROOT_PASSWORD}" <<SQL
CREATE DATABASE IF NOT EXISTS \`cloop_test\`;
GRANT ALL PRIVILEGES ON \`cloop_test\`.* TO '${MYSQL_USER}'@'%';
FLUSH PRIVILEGES;
SQL
