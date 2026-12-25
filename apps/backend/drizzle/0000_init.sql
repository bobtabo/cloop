CREATE TABLE `item_images` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`item_id` bigint NOT NULL,
	`storage_key` varchar(255) NOT NULL,
	`sort_order` tinyint NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `item_images_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_item_images_item_order` UNIQUE(`item_id`,`sort_order`)
);
--> statement-breakpoint
CREATE TABLE `item_products` (
	`item_id` bigint NOT NULL,
	`service` varchar(20) NOT NULL,
	`external_id` varchar(255) NOT NULL,
	`product_name` varchar(255) NOT NULL,
	`price` int,
	`shop_name` varchar(100),
	`url` varchar(2048) NOT NULL,
	`fetched_at` datetime NOT NULL,
	CONSTRAINT `item_products_item_id` PRIMARY KEY(`item_id`)
);
--> statement-breakpoint
CREATE TABLE `items` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`name` varchar(100) NOT NULL,
	`is_favorite` boolean NOT NULL DEFAULT false,
	`category` varchar(20) NOT NULL,
	`color` varchar(20),
	`pattern` varchar(50),
	`material` varchar(100),
	`thickness` varchar(20),
	`size` varchar(20),
	`brand` varchar(100),
	`purchase_price` int,
	`purchase_date` date,
	`purchase_shop` varchar(100),
	`memo` text,
	`deleted_at` datetime,
	`version` int NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	`updated_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `items_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_items_id_user` UNIQUE(`id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `refresh_tokens` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`family_id` varchar(36) NOT NULL,
	`token_hash` char(64) NOT NULL,
	`provider` varchar(20) NOT NULL,
	`expires_at` datetime NOT NULL,
	`used_at` datetime,
	`revoked_at` datetime,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `refresh_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_refresh_tokens_token_hash` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `user_providers` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`provider` varchar(20) NOT NULL,
	`provider_user_id` varchar(255) NOT NULL,
	`email` varchar(255),
	`avatar_url` varchar(2048),
	`last_login_at` datetime,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	`updated_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `user_providers_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_user_providers_provider_user` UNIQUE(`provider`,`provider_user_id`),
	CONSTRAINT `uq_user_providers_user_provider` UNIQUE(`user_id`,`provider`)
);
--> statement-breakpoint
CREATE TABLE `user_settings` (
	`user_id` bigint NOT NULL,
	`region` varchar(20),
	`temperature_tendency` varchar(20) NOT NULL,
	`lifestyle` varchar(20),
	`version` int NOT NULL DEFAULT 0,
	`updated_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `user_settings_user_id` PRIMARY KEY(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	`updated_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `users_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `wear_record_items` (
	`wear_record_id` bigint NOT NULL,
	`item_id` bigint NOT NULL,
	`user_id` bigint NOT NULL,
	`item_name` varchar(100) NOT NULL,
	`item_category` varchar(20) NOT NULL,
	`item_image_key` varchar(255),
	CONSTRAINT `wear_record_items_wear_record_id_item_id_pk` PRIMARY KEY(`wear_record_id`,`item_id`)
);
--> statement-breakpoint
CREATE TABLE `wear_records` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`worn_on` date NOT NULL,
	`region` varchar(20) NOT NULL,
	`scene` varchar(20),
	`weather_condition` varchar(20),
	`high_celsius` decimal(4,1),
	`low_celsius` decimal(4,1),
	`precipitation_mm` decimal(5,1),
	`humidity_percent` tinyint,
	`wind_speed_mps` decimal(4,1),
	`weather_observed_at` datetime,
	`feeling` varchar(20),
	`satisfaction` tinyint,
	`memo` text,
	`version` int NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	`updated_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `wear_records_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_wear_records_id_user` UNIQUE(`id`,`user_id`)
);
--> statement-breakpoint
ALTER TABLE `item_images` ADD CONSTRAINT `fk_item_images_item` FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `item_products` ADD CONSTRAINT `fk_item_products_item` FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `items` ADD CONSTRAINT `fk_items_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `refresh_tokens` ADD CONSTRAINT `fk_refresh_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_providers` ADD CONSTRAINT `fk_user_providers_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_settings` ADD CONSTRAINT `fk_user_settings_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `wear_record_items` ADD CONSTRAINT `fk_wear_record_items_record` FOREIGN KEY (`wear_record_id`,`user_id`) REFERENCES `wear_records`(`id`,`user_id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `wear_record_items` ADD CONSTRAINT `fk_wear_record_items_item` FOREIGN KEY (`item_id`,`user_id`) REFERENCES `items`(`id`,`user_id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `wear_records` ADD CONSTRAINT `fk_wear_records_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `idx_items_user_category` ON `items` (`user_id`,`deleted_at`,`category`);--> statement-breakpoint
CREATE INDEX `idx_refresh_tokens_user_family` ON `refresh_tokens` (`user_id`,`family_id`);--> statement-breakpoint
CREATE INDEX `idx_wear_record_items_item` ON `wear_record_items` (`item_id`);--> statement-breakpoint
CREATE INDEX `idx_wear_records_user_worn_on` ON `wear_records` (`user_id`,`worn_on`);