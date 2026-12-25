-- テスト用のデータベース（#52）。初回起動時（データが空のとき）だけ実行される。
CREATE DATABASE IF NOT EXISTS `cloop_test`;
GRANT ALL PRIVILEGES ON `cloop_test`.* TO 'cloop'@'%';
FLUSH PRIVILEGES;
