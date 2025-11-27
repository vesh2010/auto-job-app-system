import cron from "node-cron";
import LinkedInScraper from "./linkedinScraper";
import JobMatcher from "./jobMatcher";
import {
  getJobPreferences,
  getUserProfile,
  getAutomationSettings,
  getApplications,
  createJobListing,
  createApplication,
  createApplicationLog,
  upsertAutomationSettings,
} from "../db";
import { getDb } from "../db";
import { eq } from "drizzle-orm";
import { users } from "../../drizzle/schema";

interface ScheduledJob {
  userId: number;
  taskId: string;
}

class AutomationScheduler {
  private scheduledJobs: Map<number, ScheduledJob> = new Map();

  /**
   * Start automation for a user
   */
  async startAutomation(userId: number): Promise<void> {
    try {
      const settings = await getAutomationSettings(userId);

      if (!settings) {
        console.log(`[AutomationScheduler] No settings found for user ${userId}`);
        return;
      }

      if (!settings.searchSchedule) {
        console.log(`[AutomationScheduler] No schedule configured for user ${userId}`);
        return;
      }

      // Check if already scheduled
      if (this.scheduledJobs.has(userId)) {
        console.log(`[AutomationScheduler] User ${userId} already has scheduled job`);
        return;
      }

      // Schedule the job
      const task = cron.schedule(settings.searchSchedule, async () => {
        console.log(`[AutomationScheduler] Running job search for user ${userId}`);
        await this.runJobSearch(userId);
      });

      this.scheduledJobs.set(userId, { userId, taskId: String(task) });
      console.log(`[AutomationScheduler] Scheduled automation for user ${userId}`);

      // Update next run time
      await upsertAutomationSettings(userId, {
        nextRunAt: new Date(),
      });
    } catch (error) {
      console.error(`[AutomationScheduler] Error starting automation for user ${userId}:`, error);
    }
  }

  /**
   * Stop automation for a user
   */
  async stopAutomation(userId: number): Promise<void> {
    try {
      const job = this.scheduledJobs.get(userId);
      if (job) {
        // Stop all cron tasks
        cron.getTasks().forEach((task) => {
          task.stop();
        });
        this.scheduledJobs.delete(userId);
        console.log(`[AutomationScheduler] Stopped automation for user ${userId}`);
      }
    } catch (error) {
      console.error(`[AutomationScheduler] Error stopping automation for user ${userId}:`, error);
    }
  }

  /**
   * Run job search and apply to matching jobs
   */
  private async runJobSearch(userId: number): Promise<void> {
    let scraper: LinkedInScraper | null = null;

    try {
      const preferences = await getJobPreferences(userId);
      const settings = await getAutomationSettings(userId);
      const profile = await getUserProfile(userId);

      if (!preferences || !settings) {
        console.log(`[AutomationScheduler] Missing preferences or settings for user ${userId}`);
        return;
      }

      if (!settings.isEnabled) {
        console.log(`[AutomationScheduler] Automation disabled for user ${userId}`);
        return;
      }

      console.log(`[AutomationScheduler] Starting job search for user ${userId}`);

      // Initialize scraper
      scraper = new LinkedInScraper();
      await scraper.initialize();

      // Get job titles and locations
      const jobTitles = (preferences.jobTitles as string[]) || ["DevOps Engineer"];
      const locations = (preferences.locations as string[]) || ["Remote"];

      // Search for jobs
      const allJobs = [];
      for (const title of jobTitles) {
        const jobs = await scraper.searchJobs({
          keywords: title,
          locations,
          minSalary: preferences.minSalary || undefined,
          maxSalary: preferences.maxSalary || undefined,
          datePosted: "past-24h",
        });
        allJobs.push(...jobs);
      }

      console.log(`[AutomationScheduler] Found ${allJobs.length} jobs for user ${userId}`);

      // Filter and match jobs
      const matchedJobs = JobMatcher.filterJobs(
        allJobs.map((job) => ({
          ...job,
          id: 0,
          userId,
          matchScore: 0,
          discoveredAt: new Date(),
          expiresAt: null,
          salary: job.salary ?? null,
          approvalStatus: "pending",
        })),
        preferences,
        40
      );
      console.log(
        `[AutomationScheduler] ${matchedJobs.length} jobs matched user preferences for user ${userId}`
      );

      // Get already applied jobs
      // Get already applied jobs
      const appliedJobs = await getApplications(userId, 1000, 0);
      const appliedJobIds = new Set(appliedJobs.map((app) => app.linkedinJobId));

      // Apply to jobs
      let applicationsCount = 0;
      const maxApplications = settings.dailyApplicationLimit || 50;
      const delayBetweenApps = (settings.delayBetweenApplications || 5) * 1000;

      for (const matchResult of matchedJobs) {
        if (applicationsCount >= maxApplications) {
          console.log(
            `[AutomationScheduler] Reached daily limit of ${maxApplications} applications for user ${userId}`
          );
          break;
        }

        const job = matchResult.job;

        // Skip if already applied
        if (appliedJobIds.has(job.linkedinJobId || "")) {
          console.log(
            `[AutomationScheduler] Already applied to job ${job.linkedinJobId} for user ${userId}`
          );
          continue;
        }

        // Save job listing
        await createJobListing({
          userId,
          linkedinJobId: job.linkedinJobId ?? undefined,
          title: job.title ?? undefined,
          company: job.company ?? undefined,
          location: job.location ?? undefined,
          salary: job.salary ?? undefined,
          description: job.description ?? undefined,
          jobUrl: job.jobUrl ?? undefined,
          postedDate: job.postedDate ?? undefined,
          easyApplyAvailable: job.easyApplyAvailable ?? false,
          matchScore: matchResult.score,
        });

        // Apply to job
        const success = await scraper.applyToJob(job.linkedinJobId || "", userId);

        if (success) {
          // Record application
          await createApplication({
            userId,
            linkedinJobId: job.linkedinJobId ?? undefined,
            company: job.company ?? undefined,
            jobTitle: job.title ?? undefined,
            status: "submitted",
            submittedAt: new Date(),
          });

          applicationsCount++;
          console.log(
            `[AutomationScheduler] Applied to ${job.title} at ${job.company} for user ${userId}`
          );

          // Log success
          await createApplicationLog({
            userId,
            linkedinJobId: job.linkedinJobId ?? undefined,
            action: "apply",
            status: "success",
            message: `Applied to ${job.title} at ${job.company}. Match score: ${matchResult.score}`,
          });
        }

        // Add delay between applications
        await new Promise((resolve) => setTimeout(resolve, delayBetweenApps));
      }

      console.log(
        `[AutomationScheduler] Completed job search for user ${userId}. Applied to ${applicationsCount} jobs.`
      );

      // Update last run time
      await upsertAutomationSettings(userId, {
        lastRunAt: new Date(),
      });
    } catch (error) {
      console.error(`[AutomationScheduler] Error running job search for user ${userId}:`, error);

      await createApplicationLog({
        userId,
        action: "search",
        status: "failed",
        errorDetails: String(error),
      });
    } finally {
      if (scraper) {
        await scraper.close();
      }
    }
  }

  /**
   * Initialize all scheduled jobs for active users
   */
  async initializeAllSchedules(): Promise<void> {
    try {
      const db = await getDb();
      if (!db) {
        console.warn("[AutomationScheduler] Database not available");
        return;
      }

      // Get all users with active automation
      const allUsers = await db.select().from(users);

      for (const user of allUsers) {
        const settings = await getAutomationSettings(user.id);
        if (settings?.isEnabled) {
          await this.startAutomation(user.id);
        }
      }

      console.log(`[AutomationScheduler] Initialized schedules for ${allUsers.length} users`);
    } catch (error) {
      console.error("[AutomationScheduler] Error initializing schedules:", error);
    }
  }
}

export default new AutomationScheduler();
