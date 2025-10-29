CREATE TABLE `caseAssignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`caseId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('lead_attorney','attorney','paralegal') NOT NULL,
	`assignedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `caseAssignments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cases` (
	`id` int AUTO_INCREMENT NOT NULL,
	`clientName` varchar(255) NOT NULL,
	`firstName` varchar(128) NOT NULL,
	`lastName` varchar(128) NOT NULL,
	`isEstate` int NOT NULL DEFAULT 0,
	`caseNumber` varchar(128),
	`batesPrefix` varchar(32) NOT NULL,
	`currentBatesNumber` int NOT NULL DEFAULT 1,
	`driveFolderPath` text,
	`driveFolderId` varchar(128),
	`status` enum('active','archived','closed') NOT NULL DEFAULT 'active',
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cases_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `documentCategories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`caseId` int NOT NULL,
	`categoryNumber` varchar(10) NOT NULL,
	`categoryName` varchar(255) NOT NULL,
	`isDefault` int NOT NULL DEFAULT 0,
	`isApproved` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `documentCategories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `documents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`caseId` int NOT NULL,
	`categoryId` int NOT NULL,
	`filename` varchar(255) NOT NULL,
	`originalPath` text NOT NULL,
	`batesLabeledPath` text,
	`batesStart` varchar(64),
	`batesEnd` varchar(64),
	`pageCount` int NOT NULL DEFAULT 1,
	`mimeType` varchar(128),
	`fileSize` int,
	`source` enum('email','manual_upload','drive_sync') NOT NULL,
	`gmailMessageId` varchar(128),
	`extractedText` text,
	`processedBy` int,
	`processedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `documents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `processingQueue` (
	`id` int AUTO_INCREMENT NOT NULL,
	`caseId` int NOT NULL,
	`filename` varchar(255) NOT NULL,
	`tempPath` text NOT NULL,
	`source` enum('email','manual_upload','drive_sync') NOT NULL,
	`gmailMessageId` varchar(128),
	`status` enum('pending','processing','completed','failed','awaiting_approval') NOT NULL DEFAULT 'pending',
	`suggestedCategory` varchar(255),
	`errorMessage` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `processingQueue_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `systemSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`settingKey` varchar(128) NOT NULL,
	`settingValue` text,
	`isEncrypted` int NOT NULL DEFAULT 0,
	`updatedBy` int,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `systemSettings_id` PRIMARY KEY(`id`),
	CONSTRAINT `systemSettings_settingKey_unique` UNIQUE(`settingKey`)
);
