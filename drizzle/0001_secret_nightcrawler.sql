CREATE TABLE `applicationLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`applicationId` int,
	`linkedinJobId` varchar(255),
	`action` varchar(100),
	`status` varchar(50),
	`message` text,
	`errorDetails` text,
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `applicationLogs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `applications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`jobListingId` int,
	`linkedinJobId` varchar(255),
	`company` varchar(255),
	`jobTitle` varchar(255),
	`status` enum('pending','submitted','viewed','rejected','interview','offer','withdrawn') DEFAULT 'pending',
	`submittedAt` timestamp,
	`lastCheckedAt` timestamp,
	`responseAt` timestamp,
	`responseType` varchar(100),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `applications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `automationSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`isEnabled` boolean DEFAULT true,
	`dailyApplicationLimit` int DEFAULT 50,
	`delayBetweenApplications` int DEFAULT 5,
	`searchSchedule` varchar(100),
	`lastRunAt` timestamp,
	`nextRunAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `automationSettings_id` PRIMARY KEY(`id`),
	CONSTRAINT `automationSettings_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `jobListings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`linkedinJobId` varchar(255),
	`userId` int NOT NULL,
	`title` varchar(255),
	`company` varchar(255),
	`location` varchar(255),
	`salary` varchar(100),
	`description` text,
	`jobUrl` varchar(500),
	`postedDate` timestamp,
	`easyApplyAvailable` boolean DEFAULT false,
	`matchScore` float,
	`discoveredAt` timestamp NOT NULL DEFAULT (now()),
	`expiresAt` timestamp,
	CONSTRAINT `jobListings_id` PRIMARY KEY(`id`),
	CONSTRAINT `jobListings_linkedinJobId_unique` UNIQUE(`linkedinJobId`)
);
--> statement-breakpoint
CREATE TABLE `jobPreferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`jobTitles` json,
	`locations` json,
	`minSalary` int,
	`maxSalary` int,
	`jobTypes` json,
	`experienceLevels` json,
	`industries` json,
	`companySize` json,
	`workArrangement` json,
	`excludedCompanies` json,
	`excludedKeywords` json,
	`isActive` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `jobPreferences_id` PRIMARY KEY(`id`),
	CONSTRAINT `jobPreferences_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `userProfiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`resumeUrl` varchar(500),
	`resumeFileName` varchar(255),
	`fullName` varchar(255),
	`email` varchar(320),
	`phone` varchar(20),
	`location` varchar(255),
	`currentCompany` varchar(255),
	`currentRole` varchar(255),
	`yearsOfExperience` int,
	`summary` text,
	`skills` json,
	`certifications` json,
	`linkedinUrl` varchar(500),
	`linkedinUsername` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `userProfiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `userProfiles_userId_unique` UNIQUE(`userId`)
);
