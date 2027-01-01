ALTER TABLE `staffs` ADD `reapply_allowed` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `staff_approvals` DROP FOREIGN KEY `fk_staff_approvals_staff`;--> statement-breakpoint
ALTER TABLE `staff_approvals` DROP FOREIGN KEY `fk_staff_approvals_approver`;--> statement-breakpoint
RENAME TABLE `staff_approvals` TO `staff_operations`;--> statement-breakpoint
ALTER TABLE `staff_operations` RENAME COLUMN `result` TO `operation`, RENAME COLUMN `approver_staff_id` TO `operator_staff_id`, RENAME COLUMN `decided_at` TO `operated_at`, RENAME INDEX `ix_staff_approvals_staff` TO `ix_staff_operations_staff`, RENAME INDEX `ix_staff_approvals_approver` TO `ix_staff_operations_operator`;--> statement-breakpoint
ALTER TABLE `staff_operations` ADD `from_role` varchar(20), ADD `to_role` varchar(20);--> statement-breakpoint
CREATE INDEX `ix_staff_operations_operated` ON `staff_operations` (`operated_at`);--> statement-breakpoint
ALTER TABLE `staff_operations` ADD CONSTRAINT `fk_staff_operations_staff` FOREIGN KEY (`staff_id`) REFERENCES `staffs`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `staff_operations` ADD CONSTRAINT `fk_staff_operations_operator` FOREIGN KEY (`operator_staff_id`) REFERENCES `staffs`(`id`) ON DELETE set null ON UPDATE no action;
