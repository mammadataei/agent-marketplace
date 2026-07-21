CREATE TABLE `scan_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`version_id` text NOT NULL,
	`status` text NOT NULL,
	`phase1_status` text,
	`phase2_status` text,
	`findings_json` text,
	`summary` text,
	`scanned_at` text NOT NULL,
	`duration` integer,
	FOREIGN KEY (`version_id`) REFERENCES `agent_versions`(`id`) ON UPDATE no action ON DELETE no action
);
