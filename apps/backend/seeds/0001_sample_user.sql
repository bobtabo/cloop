-- 開発用のユーザー（ユーザー ID 1）と、クローゼット・着用履歴のサンプル。
-- 何度投入しても同じ状態になるよう、先にユーザーを削除する（関連するデータは ON DELETE CASCADE で消える）。
-- 画像のキーは S3 の保存領域の形（items/{ユーザー ID}/...）にしているが、画像そのものは置いていない。
DELETE FROM users WHERE id = 1;

INSERT INTO users (id) VALUES (1);

INSERT INTO user_providers (user_id, provider, provider_user_id, email, last_login_at)
VALUES (1, 'google', 'seed-google-user-1', 'seed-user@example.com', CURRENT_TIMESTAMP);

INSERT INTO user_settings (user_id, region, temperature_tendency, lifestyle)
VALUES (1, 'tokyo', 'normal', 'desk_work');

INSERT INTO items (id, user_id, name, is_favorite, category, color, material, thickness, brand)
VALUES
  (1, 1, 'ネイビーのニット', TRUE, 'tops', 'navy', 'ウール', 'thick', 'サンプルブランド'),
  (2, 1, 'ベージュのチノパン', FALSE, 'bottoms', 'beige', 'コットン', 'regular', NULL),
  (3, 1, '黒のダウンジャケット', FALSE, 'outer', 'black', 'ナイロン', 'thick', NULL),
  (4, 1, '白のスニーカー', FALSE, 'shoes', 'white', NULL, NULL, NULL);

INSERT INTO item_images (item_id, storage_key, sort_order)
VALUES
  (1, 'items/1/seed-1.jpg', 0),
  (2, 'items/1/seed-2.jpg', 0),
  (3, 'items/1/seed-3.jpg', 0),
  (4, 'items/1/seed-4.jpg', 0);

INSERT INTO wear_records (id, user_id, worn_on, region, scene, weather_condition, high_celsius, low_celsius, feeling, satisfaction, memo)
VALUES (1, 1, CURRENT_DATE - INTERVAL 1 DAY, 'tokyo', 'work', 'sunny', 11.5, 4.0, 'comfortable', 4, 'サンプルの着用履歴');

INSERT INTO wear_record_items (wear_record_id, item_id, user_id, item_name, item_category, item_image_key)
VALUES
  (1, 1, 1, 'ネイビーのニット', 'tops', 'items/1/seed-1.jpg'),
  (1, 2, 1, 'ベージュのチノパン', 'bottoms', 'items/1/seed-2.jpg'),
  (1, 4, 1, '白のスニーカー', 'shoes', 'items/1/seed-4.jpg');
