CREATE TABLE `suggestedProviders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`caseId` int NOT NULL,
	`documentId` int NOT NULL,
	`providerName` varchar(200) NOT NULL,
	`providerType` enum('hospital','insurance','employer','attorney','other') NOT NULL,
	`specialty` varchar(200),
	`npiNumber` varchar(20),
	`contactInfo` text,
	`confidence` float NOT NULL,
	`status` enum('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
	`acceptedProviderId` int,
	`reviewedBy` int,
	`reviewedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `suggestedProviders_id` PRIMARY KEY(`id`)
);
