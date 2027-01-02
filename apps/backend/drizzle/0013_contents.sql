CREATE TABLE `announcements` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`title` varchar(100) NOT NULL,
	`body` json NOT NULL,
	`publish_start_at` datetime,
	`publish_end_at` datetime,
	`revision` int NOT NULL DEFAULT 1,
	`created_staff_id` bigint NOT NULL,
	`updated_staff_id` bigint NOT NULL,
	`version` int NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	`updated_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `announcements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `announcement_revisions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`announcement_id` bigint NOT NULL,
	`revision` int NOT NULL,
	`title` varchar(100) NOT NULL,
	`body` json NOT NULL,
	`publish_start_at` datetime,
	`publish_end_at` datetime,
	`staff_id` bigint NOT NULL,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `announcement_revisions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_announcement_revisions_revision` UNIQUE(`announcement_id`,`revision`)
);
--> statement-breakpoint
CREATE TABLE `policy_versions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`kind` varchar(20) NOT NULL,
	`number` int NOT NULL,
	`summary` varchar(200) NOT NULL,
	`body` json NOT NULL,
	`effective_on` date,
	`published_staff_id` bigint,
	`published_at` datetime,
	`created_staff_id` bigint NOT NULL,
	`updated_staff_id` bigint NOT NULL,
	`version` int NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	`updated_at` datetime NOT NULL DEFAULT (CURRENT_TIMESTAMP),
	CONSTRAINT `policy_versions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_policy_versions_number` UNIQUE(`kind`,`number`)
);
--> statement-breakpoint
ALTER TABLE `announcements` ADD CONSTRAINT `fk_announcements_created_staff` FOREIGN KEY (`created_staff_id`) REFERENCES `staffs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `announcements` ADD CONSTRAINT `fk_announcements_updated_staff` FOREIGN KEY (`updated_staff_id`) REFERENCES `staffs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `announcement_revisions` ADD CONSTRAINT `fk_announcement_revisions_announcement` FOREIGN KEY (`announcement_id`) REFERENCES `announcements`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `announcement_revisions` ADD CONSTRAINT `fk_announcement_revisions_staff` FOREIGN KEY (`staff_id`) REFERENCES `staffs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `policy_versions` ADD CONSTRAINT `fk_policy_versions_published_staff` FOREIGN KEY (`published_staff_id`) REFERENCES `staffs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `policy_versions` ADD CONSTRAINT `fk_policy_versions_created_staff` FOREIGN KEY (`created_staff_id`) REFERENCES `staffs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `policy_versions` ADD CONSTRAINT `fk_policy_versions_updated_staff` FOREIGN KEY (`updated_staff_id`) REFERENCES `staffs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `ix_announcements_updated` ON `announcements` (`updated_at`);--> statement-breakpoint
CREATE INDEX `ix_announcements_publish_start` ON `announcements` (`publish_start_at`);--> statement-breakpoint
CREATE INDEX `ix_announcements_created_staff` ON `announcements` (`created_staff_id`);--> statement-breakpoint
CREATE INDEX `ix_announcements_updated_staff` ON `announcements` (`updated_staff_id`);--> statement-breakpoint
CREATE INDEX `ix_announcement_revisions_staff` ON `announcement_revisions` (`staff_id`);--> statement-breakpoint
CREATE INDEX `ix_policy_versions_effective` ON `policy_versions` (`kind`,`effective_on`);--> statement-breakpoint
CREATE INDEX `ix_policy_versions_published_staff` ON `policy_versions` (`published_staff_id`);--> statement-breakpoint
CREATE INDEX `ix_policy_versions_created_staff` ON `policy_versions` (`created_staff_id`);--> statement-breakpoint
CREATE INDEX `ix_policy_versions_updated_staff` ON `policy_versions` (`updated_staff_id`);