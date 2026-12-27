CREATE TABLE `pilot_events` (
	`id` text PRIMARY KEY NOT NULL,
	`portfolio` text NOT NULL,
	`hotel` text NOT NULL,
	`actor` text NOT NULL,
	`role` text NOT NULL,
	`department` text NOT NULL,
	`kind` text NOT NULL,
	`at` integer NOT NULL,
	`subject` text NOT NULL,
	`value` integer
);
--> statement-breakpoint
CREATE INDEX `pilot_portfolio_hotel_at` ON `pilot_events` (`portfolio`,`hotel`,`at`);