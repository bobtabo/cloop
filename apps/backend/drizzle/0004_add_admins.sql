CREATE TABLE `admins` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`email` varchar(255) NOT NULL,
	`name` varchar(100),
	`avatar_url` varchar(2048),
	`last_login_at` datetime,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	`updated_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `admins_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_admins_email` UNIQUE(`email`)
);
