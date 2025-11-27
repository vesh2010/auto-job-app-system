import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import {
  getUserProfile,
  upsertUserProfile,
  getJobPreferences,
  upsertJobPreferences,
  getApplications,
  getApplicationStats,
  createApplication,
  updateApplicationStatus,
  getAutomationSettings,
  upsertAutomationSettings,
  getApplicationLogs,
  createApplicationLog,
  getJobListings,
  getPendingJobsForApproval,
  createJobApproval,
} from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  /**
   * User Profile Management
   */
  profile: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      const profile = await getUserProfile(ctx.user.id);
      return profile || null;
    }),

    update: protectedProcedure
      .input(
        z.object({
          fullName: z.string().optional(),
          phone: z.string().optional(),
          location: z.string().optional(),
          currentCompany: z.string().optional(),
          currentRole: z.string().optional(),
          yearsOfExperience: z.number().optional(),
          summary: z.string().optional(),
          skills: z.array(z.string()).optional(),
          certifications: z.array(z.string()).optional(),
          linkedinUrl: z.string().optional(),
          linkedinUsername: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await upsertUserProfile(ctx.user.id, input);
        return { success: true };
      }),

    resume: router({
      get: protectedProcedure.query(async ({ ctx }) => {
        const profile = await getUserProfile(ctx.user.id);
        return {
          resumeUrl: profile?.resumeUrl || null,
          resumeFileName: profile?.resumeFileName || null,
        };
      }),

      update: protectedProcedure
        .input(
          z.object({
            resumeUrl: z.string(),
            resumeFileName: z.string(),
          })
        )
        .mutation(async ({ ctx, input }) => {
          await upsertUserProfile(ctx.user.id, {
            resumeUrl: input.resumeUrl,
            resumeFileName: input.resumeFileName,
          });
          return { success: true };
        }),
    }),
  }),

  /**
   * Job Preferences Management
   */
  preferences: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      const prefs = await getJobPreferences(ctx.user.id);
      return prefs || null;
    }),

    update: protectedProcedure
      .input(
        z.object({
          jobTitles: z.array(z.string()).optional(),
          locations: z.array(z.string()).optional(),
          minSalary: z.number().optional(),
          maxSalary: z.number().optional(),
          jobTypes: z.array(z.string()).optional(),
          experienceLevels: z.array(z.string()).optional(),
          industries: z.array(z.string()).optional(),
          companySize: z.array(z.string()).optional(),
          workArrangement: z.array(z.string()).optional(),
          excludedCompanies: z.array(z.string()).optional(),
          excludedKeywords: z.array(z.string()).optional(),
          isActive: z.boolean().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await upsertJobPreferences(ctx.user.id, input);
        return { success: true };
      }),
  }),

  /**
   * Applications Management
   */
  applications: router({
    list: protectedProcedure
      .input(
        z.object({
          limit: z.number().default(100),
          offset: z.number().default(0),
        })
      )
      .query(async ({ ctx, input }) => {
        const apps = await getApplications(ctx.user.id, input.limit, input.offset);
        return apps;
      }),

    stats: protectedProcedure.query(async ({ ctx }) => {
      const stats = await getApplicationStats(ctx.user.id);
      return stats;
    }),

    submit: protectedProcedure
      .input(
        z.object({
          jobListingId: z.number().optional(),
          linkedinJobId: z.string(),
          company: z.string(),
          jobTitle: z.string(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await createApplication({
          userId: ctx.user.id,
          linkedinJobId: input.linkedinJobId,
          company: input.company,
          jobTitle: input.jobTitle,
          status: "submitted",
          submittedAt: new Date(),
        });
        return { success: true };
      }),

    updateStatus: protectedProcedure
      .input(
        z.object({
          applicationId: z.number(),
          status: z.enum([
            "pending",
            "submitted",
            "viewed",
            "rejected",
            "interview",
            "offer",
            "withdrawn",
          ]),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await updateApplicationStatus(input.applicationId, input.status);
        return { success: true };
      }),
  }),

  /**
   * Job Listings Management
   */
  jobs: router({
    list: protectedProcedure
      .input(
        z.object({
          limit: z.number().default(100),
          offset: z.number().default(0),
        })
      )
      .query(async ({ ctx, input }) => {
        const jobs = await getJobListings(ctx.user.id, input.limit, input.offset);
        return jobs;
      }),

    getPendingForApproval: protectedProcedure
      .input(
        z.object({
          limit: z.number().default(50),
        })
      )
      .query(async ({ ctx, input }) => {
        const jobs = await getPendingJobsForApproval(ctx.user.id, input.limit);
        return jobs;
      }),

    approveJob: protectedProcedure
      .input(
        z.object({
          jobId: z.number(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await createJobApproval({
          userId: ctx.user.id,
          jobListingId: input.jobId,
          decision: "approved",
        });
        return { success: true };
      }),

    rejectJob: protectedProcedure
      .input(
        z.object({
          jobId: z.number(),
          reason: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await createJobApproval({
          userId: ctx.user.id,
          jobListingId: input.jobId,
          decision: "rejected",
          reason: input.reason,
        });
        return { success: true };
      }),
  }),

  /**
   * Automation Settings Management
   */
  automation: router({
    getSettings: protectedProcedure.query(async ({ ctx }) => {
      const settings = await getAutomationSettings(ctx.user.id);
      return settings || null;
    }),

    updateSettings: protectedProcedure
      .input(
        z.object({
          isEnabled: z.boolean().optional(),
          dailyApplicationLimit: z.number().optional(),
          delayBetweenApplications: z.number().optional(),
          searchSchedule: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await upsertAutomationSettings(ctx.user.id, input);
        return { success: true };
      }),

    getLogs: protectedProcedure
      .input(z.object({ limit: z.number().default(100) }))
      .query(async ({ ctx, input }) => {
        const logs = await getApplicationLogs(ctx.user.id, input.limit);
        return logs;
      }),
  }),
});

export type AppRouter = typeof appRouter;
