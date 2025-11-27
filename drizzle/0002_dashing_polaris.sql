CREATE TABLE `emailNotifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`dailySummary` boolean DEFAULT true,
	`interviewAlerts` boolean DEFAULT true,
	`offerAlerts` boolean DEFAULT true,
	`rejectionAlerts` boolean DEFAULT false,
	`newJobsAlert` boolean DEFAULT true,
	`unsubscribeToken` varchar(255),
	`lastSummaryAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `emailNotifications_id` PRIMARY KEY(`id`),
	CONSTRAINT `emailNotifications_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `extractedSkills` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`skills` json,
	`experience` json,
	`education` json,
	`certifications` json,
	`parsedAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `extractedSkills_id` PRIMARY KEY(`id`),
	CONSTRAINT `extractedSkills_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `jobApprovals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`jobListingId` int NOT NULL,
	`linkedinJobId` varchar(255),
	`decision` enum('approved','rejected') NOT NULL,
	`reason` text,
	`decidedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `jobApprovals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `jobListings` ADD `approvalStatus` enum('pending','approved','rejected','applied') DEFAULT 'pending';--> statement-breakpoint
ALTER TABLE `jobPreferences` ADD `requireApprovalBeforeApply` boolean DEFAULT false;