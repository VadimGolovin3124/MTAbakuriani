CREATE TABLE `bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`start` text NOT NULL,
	`end` text NOT NULL,
	`name` text NOT NULL,
	`contact` text NOT NULL,
	`guests` integer NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`locale` text DEFAULT 'ru' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created` text NOT NULL,
	`source` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_bookings_created` ON `bookings` (`created`);--> statement-breakpoint
CREATE INDEX `idx_bookings_status_start` ON `bookings` (`status`,`start`);--> statement-breakpoint
CREATE TABLE `nights` (
	`date` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_nights_booking` ON `nights` (`booking_id`);--> statement-breakpoint
CREATE TABLE `owners` (
	`email` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
