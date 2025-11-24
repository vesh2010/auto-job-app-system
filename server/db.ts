import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  userProfiles,
  jobPreferences,
  jobListings,
  applications,
  applicationLogs,
  automationSettings,
  InsertUserProfile,
  InsertJobPreference,
  InsertJobListing,
  InsertApplication,
  InsertApplicationLog,
  InsertAutomationSetting,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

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

/**
 * User Management
 */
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
      values.role = "admin";
      updateSet.role = "admin";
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

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * User Profile Management
 */
export async function getUserProfile(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function upsertUserProfile(
  userId: number,
  profile: Partial<InsertUserProfile>
) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user profile: database not available");
    return;
  }

  const existingProfile = await getUserProfile(userId);

  if (existingProfile) {
    await db
      .update(userProfiles)
      .set({
        ...profile,
        updatedAt: new Date(),
      })
      .where(eq(userProfiles.userId, userId));
  } else {
    await db.insert(userProfiles).values({
      userId,
      ...profile,
    } as InsertUserProfile);
  }
}

/**
 * Job Preferences Management
 */
export async function getJobPreferences(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(jobPreferences)
    .where(eq(jobPreferences.userId, userId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function upsertJobPreferences(
  userId: number,
  preferences: Partial<InsertJobPreference>
) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert job preferences: database not available");
    return;
  }

  const existingPrefs = await getJobPreferences(userId);

  if (existingPrefs) {
    await db
      .update(jobPreferences)
      .set({
        ...preferences,
        updatedAt: new Date(),
      })
      .where(eq(jobPreferences.userId, userId));
  } else {
    await db.insert(jobPreferences).values({
      userId,
      ...preferences,
    } as InsertJobPreference);
  }
}

/**
 * Job Listings Management
 */
export async function createJobListing(listing: InsertJobListing) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create job listing: database not available");
    return;
  }

  const result = await db.insert(jobListings).values(listing);
  return result;
}

export async function getJobListings(userId: number, limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(jobListings)
    .where(eq(jobListings.userId, userId))
    .limit(limit)
    .offset(offset);
}

/**
 * Applications Management
 */
export async function createApplication(app: InsertApplication) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create application: database not available");
    return;
  }

  const result = await db.insert(applications).values(app);
  return result;
}

export async function getApplications(userId: number, limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(applications)
    .where(eq(applications.userId, userId))
    .limit(limit)
    .offset(offset);
}

export async function updateApplicationStatus(
  applicationId: number,
  status: string
) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot update application: database not available");
    return;
  }

  await db
    .update(applications)
    .set({
      status: status as any,
      updatedAt: new Date(),
    })
    .where(eq(applications.id, applicationId));
}

export async function getApplicationStats(userId: number) {
  const db = await getDb();
  if (!db) return null;

  const apps = await db
    .select()
    .from(applications)
    .where(eq(applications.userId, userId));

  const stats = {
    total: apps.length,
    submitted: apps.filter((a) => a.status === "submitted").length,
    viewed: apps.filter((a) => a.status === "viewed").length,
    interview: apps.filter((a) => a.status === "interview").length,
    rejected: apps.filter((a) => a.status === "rejected").length,
    offer: apps.filter((a) => a.status === "offer").length,
  };

  return stats;
}

/**
 * Application Logs Management
 */
export async function createApplicationLog(log: InsertApplicationLog) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create application log: database not available");
    return;
  }

  await db.insert(applicationLogs).values(log);
}

export async function getApplicationLogs(userId: number, limit = 100) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(applicationLogs)
    .where(eq(applicationLogs.userId, userId))
    .limit(limit);
}

/**
 * Automation Settings Management
 */
export async function getAutomationSettings(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(automationSettings)
    .where(eq(automationSettings.userId, userId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function upsertAutomationSettings(
  userId: number,
  settings: Partial<InsertAutomationSetting>
) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert automation settings: database not available");
    return;
  }

  const existingSettings = await getAutomationSettings(userId);

  if (existingSettings) {
    await db
      .update(automationSettings)
      .set({
        ...settings,
        updatedAt: new Date(),
      })
      .where(eq(automationSettings.userId, userId));
  } else {
    await db.insert(automationSettings).values({
      userId,
      ...settings,
    } as InsertAutomationSetting);
  }
}
