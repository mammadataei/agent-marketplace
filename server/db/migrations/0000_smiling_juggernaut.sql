CREATE TABLE `agent_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`agent_id` text NOT NULL,
	`version` text NOT NULL,
	`status` text DEFAULT 'uploaded' NOT NULL,
	`changelog` text,
	`manifest_json` text,
	`artifact_url` text,
	`artifact_size` integer,
	`artifact_hash` text,
	`distribution_type` text DEFAULT 'package' NOT NULL,
	`base_url` text,
	`published_at` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`agent_id`) REFERENCES `agents`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `agent_versions_agent_id_version_unique` ON `agent_versions` (`agent_id`,`version`);--> statement-breakpoint
CREATE TABLE `agents` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`display_name` text NOT NULL,
	`description` text,
	`icon_url` text,
	`tags` text,
	`author` text NOT NULL,
	`license` text,
	`homepage` text,
	`pricing_model` text DEFAULT 'purchase' NOT NULL,
	`price` integer,
	`guide_md` text,
	`manifest_json` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `agents_name_unique` ON `agents` (`name`);