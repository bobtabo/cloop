CREATE TABLE `user_operations` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` bigint NOT NULL,
	`operation` varchar(20) NOT NULL,
	`reason` varchar(500),
	`operator_staff_id` bigint NOT NULL,
	`operated_at` datetime NOT NULL,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `user_operations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `status` varchar(20) DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_operations` ADD CONSTRAINT `fk_user_operations_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_operations` ADD CONSTRAINT `fk_user_operations_operator` FOREIGN KEY (`operator_staff_id`) REFERENCES `staffs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `ix_user_operations_user_operated` ON `user_operations` (`user_id`,`operated_at`);--> statement-breakpoint
CREATE INDEX `ix_user_operations_operator` ON `user_operations` (`operator_staff_id`);--> statement-breakpoint
CREATE INDEX `ix_users_status_created` ON `users` (`status`,`created_at`);