CREATE TABLE `opervia_accounts` (
	`user_id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`verifier` text NOT NULL,
	`recovery` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `opervia_accounts_email_unique` ON `opervia_accounts` (`email`);--> statement-breakpoint
CREATE TABLE `opervia_attempts` (
	`scope` text PRIMARY KEY NOT NULL,
	`since` integer NOT NULL,
	`requests` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `opervia_sessions` (
	`digest` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`issued` integer NOT NULL,
	`active` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `opervia_accounts`(`user_id`) ON UPDATE no action ON DELETE cascade
);
