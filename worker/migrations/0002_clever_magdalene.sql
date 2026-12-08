CREATE TABLE `telegram_accounts` (
	`phone` text PRIMARY KEY NOT NULL,
	`chat_id` text NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `telegram_accounts_chat_id_unique` ON `telegram_accounts` (`chat_id`);