CREATE TABLE `entries` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`distillery` text,
	`expression` text,
	`name_override` text,
	`origin` text,
	`flavor_tags` text NOT NULL,
	`slider_sweet_dry` real,
	`slider_light_full` real,
	`slider_smooth_punchy` real,
	`verdict` text NOT NULL,
	`notes` text,
	`price_paid` text,
	`logged_at` text NOT NULL,
	`activity_at` text NOT NULL,
	CONSTRAINT "entries_flavor_tags_json_array_check" CHECK(json_valid("entries"."flavor_tags") and json_type("entries"."flavor_tags") = 'array'),
	CONSTRAINT "entries_verdict_check" CHECK("entries"."verdict" in ('Disliked', 'Fine', 'Liked', 'Loved'))
);
