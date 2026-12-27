CREATE TABLE `orders` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`placed` integer NOT NULL,
	`step` integer NOT NULL,
	`receipt` text NOT NULL,
	PRIMARY KEY(`owner`, `id`)
);
--> statement-breakpoint
CREATE INDEX `history` ON `orders` (`owner`,`placed`);