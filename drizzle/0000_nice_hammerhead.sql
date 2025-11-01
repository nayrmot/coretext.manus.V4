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
	`zDriveBasePath` text,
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
	`googleDriveOriginalId` varchar(128),
	`googleDriveBatesId` varchar(128),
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
CREATE TABLE `roleChangeAudits` (
	`id` int AUTO_INCREMENT NOT NULL,
	`performedBy` int NOT NULL,
	`actionType` varchar(64) NOT NULL DEFAULT 'bulk_role_change',
	`affectedUserIds` text NOT NULL,
	`oldRoles` text NOT NULL,
	`newRole` enum('user','admin') NOT NULL,
	`userCount` int NOT NULL,
	`performedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `roleChangeAudits_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`setting_key` varchar(100) NOT NULL,
	`setting_value` text,
	`is_encrypted` tinyint NOT NULL DEFAULT 0,
	`updated_by` int,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `settings_setting_key_unique` UNIQUE(`setting_key`)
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
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
