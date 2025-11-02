CREATE TABLE `customSubfolders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`caseId` int NOT NULL,
	`parentFolder` varchar(255) NOT NULL,
	`folderName` varchar(255) NOT NULL,
	`folderPath` text NOT NULL,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `customSubfolders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `providers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`providerType` enum('hospital','insurance','employer','attorney','other') NOT NULL,
	`address` text,
	`contactInfo` text,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `providers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `documents` ADD `providerId` int;--> statement-breakpoint
ALTER TABLE `documents` ADD `documentGroupId` varchar(100);--> statement-breakpoint
ALTER TABLE `documents` ADD `versionNumber` int DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `documents` ADD `obtainedBy` enum('plaintiff','defendant','direct','third_party');--> statement-breakpoint
ALTER TABLE `documents` ADD `obtainedDate` timestamp;--> statement-breakpoint
ALTER TABLE `documents` ADD `producedDate` timestamp;--> statement-breakpoint
ALTER TABLE `documents` ADD `sourceType` varchar(50);--> statement-breakpoint
ALTER TABLE `documents` ADD `sourceLabel` varchar(200);--> statement-breakpoint
ALTER TABLE `documents` ADD `productionSet` varchar(255);--> statement-breakpoint
ALTER TABLE `documents` ADD `isDuplicate` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `documents` ADD `primaryVersionId` int;