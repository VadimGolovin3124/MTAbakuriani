CREATE TABLE `guests` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`kind` text NOT NULL,
	`recipient` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`created` text NOT NULL,
	`provider_id` text,
	`error` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_notifications_status` ON `notifications` (`status`,`created`);--> statement-breakpoint
CREATE INDEX `idx_notifications_provider` ON `notifications` (`provider_id`);--> statement-breakpoint
CREATE TABLE `oauth_states` (
	`hash` text PRIMARY KEY NOT NULL,
	`nonce` text NOT NULL,
	`verifier` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `guest_sessions` (
	`hash` text PRIMARY KEY NOT NULL,
	`guest_id` text NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`guest_id`) REFERENCES `guests`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_sessions_expires` ON `guest_sessions` (`expires`);--> statement-breakpoint
CREATE TABLE `webhook_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `bookings` ADD `guest_id` text;--> statement-breakpoint
CREATE INDEX `idx_bookings_guest` ON `bookings` (`guest_id`,`created`);