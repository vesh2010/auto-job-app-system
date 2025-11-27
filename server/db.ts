import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, jobApprovals, extractedSkills, emailNotifications, jobListings } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Job Approval Functions
export async function createJobApproval(data: {
  userId: number;
  jobListingId: number;
  linkedinJobId?: string;
  decision: "approved" | "rejected";
  reason?: string;
}) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create job approval: database not available");
    return;
  }

  try {
    await db.insert(jobApprovals).values({
      userId: data.userId,
      jobListingId: data.jobListingId,
      linkedinJobId: data.linkedinJobId,
      decision: data.decision,
      reason: data.reason,
      decidedAt: new Date(),
      createdAt: new Date(),
    });

    // Update job listing approval status
    await db.update(jobListings)
      .set({ approvalStatus: data.decision === "approved" ? "approved" : "rejected" })
      .where(eq(jobListings.id, data.jobListingId));
  } catch (error) {
    console.error("[Database] Failed to create job approval:", error);
    throw error;
  }
}

export async function getJobApprovals(userId: number, limit: number = 100, offset: number = 0) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get job approvals: database not available");
    return [];
  }

  try {
    const result = await db
      .select()
      .from(jobApprovals)
      .where(eq(jobApprovals.userId, userId))
      .limit(limit)
      .offset(offset);

    return result;
  } catch (error) {
    console.error("[Database] Failed to get job approvals:", error);
    return [];
  }
}

export async function getPendingJobsForApproval(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get pending jobs: database not available");
    return [];
  }

  try {
    const result = await db
      .select()
      .from(jobListings)
      .where(eq(jobListings.approvalStatus, "pending") && eq(jobListings.userId, userId))
      .orderBy(jobListings.matchScore)
      .limit(limit);

    return result;
  } catch (error) {
    console.error("[Database] Failed to get pending jobs:", error);
    return [];
  }
}

// Extracted Skills Functions
export async function upsertExtractedSkills(data: {
  userId: number;
  skills?: string[];
  experience?: Record<string, unknown>[];
  education?: Record<string, unknown>[];
  certifications?: string[];
}) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert extracted skills: database not available");
    return;
  }

  try {
    const existing = await db
      .select()
      .from(extractedSkills)
      .where(eq(extractedSkills.userId, data.userId))
      .limit(1);

    if (existing.length > 0) {
      await db.update(extractedSkills)
        .set({
          skills: JSON.stringify(data.skills || []),
          experience: JSON.stringify(data.experience || []),
          education: JSON.stringify(data.education || []),
          certifications: JSON.stringify(data.certifications || []),
          updatedAt: new Date(),
        })
        .where(eq(extractedSkills.userId, data.userId));
    } else {
      await db.insert(extractedSkills).values({
        userId: data.userId,
        skills: JSON.stringify(data.skills || []),
        experience: JSON.stringify(data.experience || []),
        education: JSON.stringify(data.education || []),
        certifications: JSON.stringify(data.certifications || []),
        parsedAt: new Date(),
        updatedAt: new Date(),
      });
    }
  } catch (error) {
    console.error("[Database] Failed to upsert extracted skills:", error);
    throw error;
  }
}

export async function getExtractedSkills(userId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get extracted skills: database not available");
    return null;
  }

  try {
    const result = await db
      .select()
      .from(extractedSkills)
      .where(eq(extractedSkills.userId, userId))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get extracted skills:", error);
    return null;
  }
}

// Email Notification Functions
export async function upsertEmailNotification(data: {
  userId: number;
  email: string;
  dailySummary?: boolean;
  interviewAlerts?: boolean;
  offerAlerts?: boolean;
  rejectionAlerts?: boolean;
  newJobsAlert?: boolean;
}) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert email notification: database not available");
    return;
  }

  try {
    const existing = await db
      .select()
      .from(emailNotifications)
      .where(eq(emailNotifications.userId, data.userId))
      .limit(1);

    const unsubscribeToken = require('crypto').randomBytes(32).toString('hex');

    if (existing.length > 0) {
      await db.update(emailNotifications)
        .set({
          email: data.email,
          dailySummary: data.dailySummary !== undefined ? data.dailySummary : existing[0].dailySummary,
          interviewAlerts: data.interviewAlerts !== undefined ? data.interviewAlerts : existing[0].interviewAlerts,
          offerAlerts: data.offerAlerts !== undefined ? data.offerAlerts : existing[0].offerAlerts,
          rejectionAlerts: data.rejectionAlerts !== undefined ? data.rejectionAlerts : existing[0].rejectionAlerts,
          newJobsAlert: data.newJobsAlert !== undefined ? data.newJobsAlert : existing[0].newJobsAlert,
          updatedAt: new Date(),
        })
        .where(eq(emailNotifications.userId, data.userId));
    } else {
      await db.insert(emailNotifications).values({
        userId: data.userId,
        email: data.email,
        dailySummary: data.dailySummary ?? true,
        interviewAlerts: data.interviewAlerts ?? true,
        offerAlerts: data.offerAlerts ?? true,
        rejectionAlerts: data.rejectionAlerts ?? false,
        newJobsAlert: data.newJobsAlert ?? true,
        unsubscribeToken,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
  } catch (error) {
    console.error("[Database] Failed to upsert email notification:", error);
    throw error;
  }
}

export async function getEmailNotification(userId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get email notification: database not available");
    return null;
  }

  try {
    const result = await db
      .select()
      .from(emailNotifications)
      .where(eq(emailNotifications.userId, userId))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get email notification:", error);
    return null;
  }
}

// TODO: add more feature queries here as your schema grows.


// User Profile Functions
export async function getUserProfile(userId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user profile: database not available");
    return null;
  }

  try {
    const { userProfiles } = await import("../drizzle/schema");
    const result = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get user profile:", error);
    return null;
  }
}

// Job Preferences Functions
export async function getJobPreferences(userId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get job preferences: database not available");
    return null;
  }

  try {
    const { jobPreferences } = await import("../drizzle/schema");
    const result = await db
      .select()
      .from(jobPreferences)
      .where(eq(jobPreferences.userId, userId))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get job preferences:", error);
    return null;
  }
}

// Job Listings Functions
export async function createJobListing(data: {
  userId: number;
  linkedinJobId?: string;
  title?: string;
  company?: string;
  location?: string;
  salary?: string;
  description?: string;
  jobUrl?: string;
  postedDate?: Date;
  easyApplyAvailable?: boolean;
  matchScore?: number;
}) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create job listing: database not available");
    return;
  }

  try {
    await db.insert(jobListings).values({
      userId: data.userId,
      linkedinJobId: data.linkedinJobId,
      title: data.title,
      company: data.company,
      location: data.location,
      salary: data.salary,
      description: data.description,
      jobUrl: data.jobUrl,
      postedDate: data.postedDate,
      easyApplyAvailable: data.easyApplyAvailable ?? false,
      matchScore: data.matchScore ?? 0,
      approvalStatus: "pending",
      discoveredAt: new Date(),
      expiresAt: null,
    });
  } catch (error) {
    console.error("[Database] Failed to create job listing:", error);
  }
}

// Applications Functions
export async function createApplication(data: {
  userId: number;
  linkedinJobId?: string;
  company?: string;
  jobTitle?: string;
  status?: string;
  submittedAt?: Date;
}) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create application: database not available");
    return;
  }

  try {
    const { applications } = await import("../drizzle/schema");
    await db.insert(applications).values({
      userId: data.userId,
      linkedinJobId: data.linkedinJobId,
      company: data.company,
      jobTitle: data.jobTitle,
      status: (data.status as any) ?? "pending",
      submittedAt: data.submittedAt,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  } catch (error) {
    console.error("[Database] Failed to create application:", error);
  }
}

export async function getApplications(userId: number, limit: number = 100, offset: number = 0) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get applications: database not available");
    return [];
  }

  try {
    const { applications } = await import("../drizzle/schema");
    const result = await db
      .select()
      .from(applications)
      .where(eq(applications.userId, userId))
      .limit(limit)
      .offset(offset);

    return result;
  } catch (error) {
    console.error("[Database] Failed to get applications:", error);
    return [];
  }
}

// Application Logs Functions
export async function createApplicationLog(data: {
  userId: number;
  linkedinJobId?: string;
  action?: string;
  status?: string;
  message?: string;
  errorDetails?: string;
}) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create application log: database not available");
    return;
  }

  try {
    const { applicationLogs } = await import("../drizzle/schema");
    await db.insert(applicationLogs).values({
      userId: data.userId,
      linkedinJobId: data.linkedinJobId,
      action: data.action,
      status: data.status,
      message: data.message,
      errorDetails: data.errorDetails,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("[Database] Failed to create application log:", error);
  }
}

// Automation Settings Functions
export async function getAutomationSettings(userId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get automation settings: database not available");
    return null;
  }

  try {
    const { automationSettings } = await import("../drizzle/schema");
    const result = await db
      .select()
      .from(automationSettings)
      .where(eq(automationSettings.userId, userId))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get automation settings:", error);
    return null;
  }
}

export async function upsertAutomationSettings(userId: number, data: {
  isEnabled?: boolean;
  dailyApplicationLimit?: number;
  delayBetweenApplications?: number;
  searchSchedule?: string;
  lastRunAt?: Date;
  nextRunAt?: Date;
}) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert automation settings: database not available");
    return;
  }

  try {
    const { automationSettings } = await import("../drizzle/schema");
    const existing = await db
      .select()
      .from(automationSettings)
      .where(eq(automationSettings.userId, userId))
      .limit(1);

    if (existing.length > 0) {
      await db.update(automationSettings)
        .set({
          isEnabled: data.isEnabled !== undefined ? data.isEnabled : existing[0].isEnabled,
          dailyApplicationLimit: data.dailyApplicationLimit !== undefined ? data.dailyApplicationLimit : existing[0].dailyApplicationLimit,
          delayBetweenApplications: data.delayBetweenApplications !== undefined ? data.delayBetweenApplications : existing[0].delayBetweenApplications,
          searchSchedule: data.searchSchedule !== undefined ? data.searchSchedule : existing[0].searchSchedule,
          lastRunAt: data.lastRunAt !== undefined ? data.lastRunAt : existing[0].lastRunAt,
          nextRunAt: data.nextRunAt !== undefined ? data.nextRunAt : existing[0].nextRunAt,
          updatedAt: new Date(),
        })
        .where(eq(automationSettings.userId, userId));
    } else {
      await db.insert(automationSettings).values({
        userId,
        isEnabled: data.isEnabled ?? true,
        dailyApplicationLimit: data.dailyApplicationLimit ?? 50,
        delayBetweenApplications: data.delayBetweenApplications ?? 5,
        searchSchedule: data.searchSchedule ?? "0 9 * * *",
        lastRunAt: data.lastRunAt,
        nextRunAt: data.nextRunAt,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
  } catch (error) {
    console.error("[Database] Failed to upsert automation settings:", error);
  }
}


export async function getJobListings(userId: number, limit: number = 100, offset: number = 0) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get job listings: database not available");
    return [];
  }

  try {
    const result = await db
      .select()
      .from(jobListings)
      .where(eq(jobListings.userId, userId))
      .limit(limit)
      .offset(offset);

    return result;
  } catch (error) {
    console.error("[Database] Failed to get job listings:", error);
    return [];
  }
}


export async function upsertUserProfile(userId: number, data: {
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  currentCompany?: string;
  currentRole?: string;
  yearsOfExperience?: number;
  summary?: string;
  skills?: string[];
  linkedinUrl?: string;
  linkedinUsername?: string;
  resumeUrl?: string;
  resumeFileName?: string;
}) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user profile: database not available");
    return;
  }

  try {
    const { userProfiles } = await import("../drizzle/schema");
    const existing = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);

    if (existing.length > 0) {
      await db.update(userProfiles)
        .set({
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          location: data.location,
          currentCompany: data.currentCompany,
          currentRole: data.currentRole,
          yearsOfExperience: data.yearsOfExperience,
          summary: data.summary,
          skills: data.skills ? JSON.stringify(data.skills) : undefined,
          linkedinUrl: data.linkedinUrl,
          linkedinUsername: data.linkedinUsername,
          resumeUrl: data.resumeUrl,
          resumeFileName: data.resumeFileName,
          updatedAt: new Date(),
        })
        .where(eq(userProfiles.userId, userId));
    } else {
      await db.insert(userProfiles).values({
        userId,
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        location: data.location,
        currentCompany: data.currentCompany,
        currentRole: data.currentRole,
        yearsOfExperience: data.yearsOfExperience,
        summary: data.summary,
        skills: data.skills ? JSON.stringify(data.skills) : null,
        linkedinUrl: data.linkedinUrl,
        linkedinUsername: data.linkedinUsername,
        resumeUrl: data.resumeUrl,
        resumeFileName: data.resumeFileName,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
  } catch (error) {
    console.error("[Database] Failed to upsert user profile:", error);
    throw error;
  }
}

export async function upsertJobPreferences(userId: number, data: {
  jobTitles?: string[];
  locations?: string[];
  minSalary?: number;
  maxSalary?: number;
  workArrangement?: string[];
  excludedCompanies?: string[];
  excludedKeywords?: string[];
  requireApprovalBeforeApply?: boolean;
}) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert job preferences: database not available");
    return;
  }

  try {
    const { jobPreferences } = await import("../drizzle/schema");
    const existing = await db
      .select()
      .from(jobPreferences)
      .where(eq(jobPreferences.userId, userId))
      .limit(1);

    if (existing.length > 0) {
      await db.update(jobPreferences)
        .set({
          jobTitles: data.jobTitles ? JSON.stringify(data.jobTitles) : undefined,
          locations: data.locations ? JSON.stringify(data.locations) : undefined,
          minSalary: data.minSalary,
          maxSalary: data.maxSalary,
          workArrangement: data.workArrangement ? JSON.stringify(data.workArrangement) : undefined,
          excludedCompanies: data.excludedCompanies ? JSON.stringify(data.excludedCompanies) : undefined,
          excludedKeywords: data.excludedKeywords ? JSON.stringify(data.excludedKeywords) : undefined,
          requireApprovalBeforeApply: data.requireApprovalBeforeApply,
          updatedAt: new Date(),
        })
        .where(eq(jobPreferences.userId, userId));
    } else {
      await db.insert(jobPreferences).values({
        userId,
        jobTitles: data.jobTitles ? JSON.stringify(data.jobTitles) : null,
        locations: data.locations ? JSON.stringify(data.locations) : null,
        minSalary: data.minSalary,
        maxSalary: data.maxSalary,
        workArrangement: data.workArrangement ? JSON.stringify(data.workArrangement) : null,
        excludedCompanies: data.excludedCompanies ? JSON.stringify(data.excludedCompanies) : null,
        excludedKeywords: data.excludedKeywords ? JSON.stringify(data.excludedKeywords) : null,
        requireApprovalBeforeApply: data.requireApprovalBeforeApply ?? false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
  } catch (error) {
    console.error("[Database] Failed to upsert job preferences:", error);
    throw error;
  }
}

export async function getApplicationStats(userId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get application stats: database not available");
    return null;
  }

  try {
    const { applications } = await import("../drizzle/schema");
    const allApps = await db
      .select()
      .from(applications)
      .where(eq(applications.userId, userId));

    return {
      total: allApps.length,
      submitted: allApps.filter((a) => a.status === "submitted").length,
      viewed: allApps.filter((a) => a.status === "viewed").length,
      interview: allApps.filter((a) => a.status === "interview").length,
      offer: allApps.filter((a) => a.status === "offer").length,
      rejected: allApps.filter((a) => a.status === "rejected").length,
    };
  } catch (error) {
    console.error("[Database] Failed to get application stats:", error);
    return null;
  }
}

export async function updateApplicationStatus(applicationId: number, status: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot update application status: database not available");
    return;
  }

  try {
    const { applications } = await import("../drizzle/schema");
    await db.update(applications)
      .set({
        status: status as any,
        updatedAt: new Date(),
      })
      .where(eq(applications.id, applicationId));
  } catch (error) {
    console.error("[Database] Failed to update application status:", error);
    throw error;
  }
}

export async function getApplicationLogs(userId: number, limit: number = 100, offset: number = 0) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get application logs: database not available");
    return [];
  }

  try {
    const { applicationLogs } = await import("../drizzle/schema");
    const result = await db
      .select()
      .from(applicationLogs)
      .where(eq(applicationLogs.userId, userId))
      .limit(limit)
      .offset(offset);

    return result;
  } catch (error) {
    console.error("[Database] Failed to get application logs:", error);
    return [];
  }
}
