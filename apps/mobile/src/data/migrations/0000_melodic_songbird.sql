CREATE TABLE `draft` (
	`id` integer PRIMARY KEY NOT NULL,
	`draft_entry` text,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `meta` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text
);
