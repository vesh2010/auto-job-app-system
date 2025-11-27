// This file contains the job approval procedures to be added to the jobs router

export const jobApprovalProcedures = `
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
`;
