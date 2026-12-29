ALTER TABLE `entries` ADD `nose_flavor_tags` text CHECK (nose_flavor_tags IS NULL OR (json_valid(nose_flavor_tags) AND json_type(nose_flavor_tags) = 'array'));
--> statement-breakpoint
ALTER TABLE `entries` ADD `finish_flavor_tags` text CHECK (finish_flavor_tags IS NULL OR (json_valid(finish_flavor_tags) AND json_type(finish_flavor_tags) = 'array'));
--> statement-breakpoint
ALTER TABLE `entries` ADD `finish_afterfeel` text CHECK (finish_afterfeel IS NULL OR (json_valid(finish_afterfeel) AND json_type(finish_afterfeel) = 'array'));
--> statement-breakpoint
ALTER TABLE `entries` ADD `finish_persistence` text CHECK (finish_persistence IS NULL OR (finish_persistence IN ('short','medium','long')));
