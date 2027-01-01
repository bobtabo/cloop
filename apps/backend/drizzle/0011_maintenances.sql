CREATE TABLE `maintenances` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`start_at` datetime NOT NULL,
	`end_at` datetime,
	`ended_at` datetime,
	`cancelled_at` datetime,
	`message` varchar(200) NOT NULL,
	`created_staff_id` bigint NOT NULL,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	`updated_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `maintenances_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `maintenances` ADD CONSTRAINT `fk_maintenances_created_staff` FOREIGN KEY (`created_staff_id`) REFERENCES `staffs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `ix_maintenances_start` ON `maintenances` (`start_at`);--> statement-breakpoint
CREATE INDEX `ix_maintenances_created_staff` ON `maintenances` (`created_staff_id`);