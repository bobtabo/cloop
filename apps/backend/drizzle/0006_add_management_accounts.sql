CREATE TABLE `management_accounts` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`google_user_id` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`name` varchar(100),
	`avatar_url` varchar(2048),
	`role` varchar(20) NOT NULL DEFAULT 'guest',
	`status` varchar(20) NOT NULL DEFAULT 'pending',
	`last_login_at` datetime,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	`updated_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `management_accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_management_accounts_google_user` UNIQUE(`google_user_id`)
);
--> statement-breakpoint
CREATE TABLE `management_account_approvals` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`management_account_id` bigint NOT NULL,
	`result` varchar(20) NOT NULL,
	`approver_account_id` bigint,
	`channel` varchar(20) NOT NULL,
	`decided_at` datetime NOT NULL,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `management_account_approvals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `management_account_approvals` ADD CONSTRAINT `fk_management_account_approvals_account` FOREIGN KEY (`management_account_id`) REFERENCES `management_accounts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `management_account_approvals` ADD CONSTRAINT `fk_management_account_approvals_approver` FOREIGN KEY (`approver_account_id`) REFERENCES `management_accounts`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `ix_management_accounts_email` ON `management_accounts` (`email`);--> statement-breakpoint
CREATE INDEX `ix_management_accounts_status_created` ON `management_accounts` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `ix_management_account_approvals_account` ON `management_account_approvals` (`management_account_id`);--> statement-breakpoint
CREATE INDEX `ix_management_account_approvals_approver` ON `management_account_approvals` (`approver_account_id`);