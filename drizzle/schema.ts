import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, float, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * User profiles table - Extended user information including resume and professional details
 */
export const userProfiles = mysqlTable("userProfiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  resumeUrl: varchar("resumeUrl", { length: 500 }),
  resumeFileName: varchar("resumeFileName", { length: 255 }),
  fullName: varchar("fullName", { length: 255 }),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 20 }),
  location: varchar("location", { length: 255 }),
  currentCompany: varchar("currentCompany", { length: 255 }),
  currentRole: varchar("currentRole", { length: 255 }),
  yearsOfExperience: int("yearsOfExperience"),
  summary: text("summary"),
  skills: json("skills"), // Array of skills
  certifications: json("certifications"), // Array of certifications
  linkedinUrl: varchar("linkedinUrl", { length: 500 }),
  linkedinUsername: varchar("linkedinUsername", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = typeof userProfiles.$inferInsert;

/**
 * Job preferences table - Stores user's job search preferences and filters
 */
export const jobPreferences = mysqlTable("jobPreferences", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  jobTitles: json("jobTitles"), // Array: ["DevOps Engineer", "Cloud Engineer", "SRE"]
  locations: json("locations"), // Array: ["Noida", "Remote", "Bangalore"]
  minSalary: int("minSalary"), // in LPA
  maxSalary: int("maxSalary"),
  jobTypes: json("jobTypes"), // Array: ["Full-time", "Contract"]
  experienceLevels: json("experienceLevels"), // Array: ["Mid-level", "Senior"]
  industries: json("industries"), // Array of preferred industries
  companySize: json("companySize"), // Array: ["Startup", "Mid-size", "Enterprise"]
  workArrangement: json("workArrangement"), // Array: ["Remote", "Hybrid", "On-site"]
  excludedCompanies: json("excludedCompanies"), // Array of companies to skip
  excludedKeywords: json("excludedKeywords"), // Array of keywords to avoid
  requireApprovalBeforeApply: boolean("requireApprovalBeforeApply").default(false),
  isActive: boolean("isActive").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type JobPreference = typeof jobPreferences.$inferSelect;
export type InsertJobPreference = typeof jobPreferences.$inferInsert;

/**
 * Job listings table - Caches discovered job listings from LinkedIn
 */
export const jobListings = mysqlTable("jobListings", {
  id: int("id").autoincrement().primaryKey(),
  linkedinJobId: varchar("linkedinJobId", { length: 255 }).unique(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 255 }),
  company: varchar("company", { length: 255 }),
  location: varchar("location", { length: 255 }),
  salary: varchar("salary", { length: 100 }),
  description: text("description"),
  jobUrl: varchar("jobUrl", { length: 500 }),
  postedDate: timestamp("postedDate"),
  easyApplyAvailable: boolean("easyApplyAvailable").default(false),
  matchScore: float("matchScore"), // 0-100 based on user preferences
  approvalStatus: mysqlEnum("approvalStatus", ["pending", "approved", "rejected", "applied"]).default("pending"),
  discoveredAt: timestamp("discoveredAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt"),
});

export type JobListing = typeof jobListings.$inferSelect;
export type InsertJobListing = typeof jobListings.$inferInsert;

/**
 * Job approvals table - Tracks manual approvals/rejections of jobs before applying
 */
export const jobApprovals = mysqlTable("jobApprovals", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  jobListingId: int("jobListingId").notNull(),
  linkedinJobId: varchar("linkedinJobId", { length: 255 }),
  decision: mysqlEnum("decision", ["approved", "rejected"]).notNull(),
  reason: text("reason"), // Optional reason for rejection
  decidedAt: timestamp("decidedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type JobApproval = typeof jobApprovals.$inferSelect;
export type InsertJobApproval = typeof jobApprovals.$inferInsert;

/**
 * Applications table - Tracks all job applications submitted by the system
 */
export const applications = mysqlTable("applications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  jobListingId: int("jobListingId"),
  linkedinJobId: varchar("linkedinJobId", { length: 255 }),
  company: varchar("company", { length: 255 }),
  jobTitle: varchar("jobTitle", { length: 255 }),
  status: mysqlEnum("status", [
    "pending",
    "submitted",
    "viewed",
    "rejected",
    "interview",
    "offer",
    "withdrawn",
  ]).default("pending"),
  submittedAt: timestamp("submittedAt"),
  lastCheckedAt: timestamp("lastCheckedAt"),
  responseAt: timestamp("responseAt"),
  responseType: varchar("responseType", { length: 100 }), // 'rejection', 'interview_invite', 'offer', etc.
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Application = typeof applications.$inferSelect;
export type InsertApplication = typeof applications.$inferInsert;

/**
 * Application logs table - Detailed logs for debugging and monitoring
 */
export const applicationLogs = mysqlTable("applicationLogs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  applicationId: int("applicationId"),
  linkedinJobId: varchar("linkedinJobId", { length: 255 }),
  action: varchar("action", { length: 100 }), // 'scrape', 'filter', 'form_fill', 'submit', 'error'
  status: varchar("status", { length: 50 }), // 'success', 'failed', 'skipped'
  message: text("message"),
  errorDetails: text("errorDetails"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export type ApplicationLog = typeof applicationLogs.$inferSelect;
export type InsertApplicationLog = typeof applicationLogs.$inferInsert;

/**
 * Automation settings table - Stores user's automation preferences and schedule
 */
export const automationSettings = mysqlTable("automationSettings", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  isEnabled: boolean("isEnabled").default(true),
  dailyApplicationLimit: int("dailyApplicationLimit").default(50),
  delayBetweenApplications: int("delayBetweenApplications").default(5), // in seconds
  searchSchedule: varchar("searchSchedule", { length: 100 }), // cron expression
  lastRunAt: timestamp("lastRunAt"),
  nextRunAt: timestamp("nextRunAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AutomationSetting = typeof automationSettings.$inferSelect;
export type InsertAutomationSetting = typeof automationSettings.$inferInsert;

/**
 * Extracted skills table - Stores skills parsed from user's resume
 */
export const extractedSkills = mysqlTable("extractedSkills", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  skills: json("skills"), // Array of extracted skills with proficiency levels
  experience: json("experience"), // Array of work experience
  education: json("education"), // Array of education
  certifications: json("certifications"), // Array of certifications
  parsedAt: timestamp("parsedAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ExtractedSkill = typeof extractedSkills.$inferSelect;
export type InsertExtractedSkill = typeof extractedSkills.$inferInsert;

/**
 * Email notifications table - Stores email notification preferences and history
 */
export const emailNotifications = mysqlTable("emailNotifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  email: varchar("email", { length: 320 }).notNull(),
  dailySummary: boolean("dailySummary").default(true),
  interviewAlerts: boolean("interviewAlerts").default(true),
  offerAlerts: boolean("offerAlerts").default(true),
  rejectionAlerts: boolean("rejectionAlerts").default(false),
  newJobsAlert: boolean("newJobsAlert").default(true),
  unsubscribeToken: varchar("unsubscribeToken", { length: 255 }),
  lastSummaryAt: timestamp("lastSummaryAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type EmailNotification = typeof emailNotifications.$inferSelect;
export type InsertEmailNotification = typeof emailNotifications.$inferInsert;
