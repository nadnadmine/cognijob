import { Router } from "express";
import { count, eq } from "drizzle-orm";
import { db, schema } from "../../db/index.js";
import { ensureRecruiterCompanyMembership } from "../../lib/access.js";
import { successResponse } from "../../lib/api-response.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";

export const jobSummaryRouter = Router();

jobSummaryRouter.get(
  "/",
  authenticate,
  authorize("recruiter"),
  async (req, res, next) => {
    try {
      const membership = await ensureRecruiterCompanyMembership(req.user!.userId);
      const companyId = membership.companyId;

      const [jobRows, appRows] = await Promise.all([
        db
          .select({
            status: schema.jobListings.status,
            total: count()
          })
          .from(schema.jobListings)
          .where(eq(schema.jobListings.companyId, companyId))
          .groupBy(schema.jobListings.status),

        db
          .select({
            status: schema.jobApplications.recruiterStatus,
            total: count()
          })
          .from(schema.jobApplications)
          .innerJoin(
            schema.jobListings,
            eq(schema.jobApplications.jobId, schema.jobListings.jobId)
          )
          .where(eq(schema.jobListings.companyId, companyId))
          .groupBy(schema.jobApplications.recruiterStatus)
      ]);

      const jobCountMap = Object.fromEntries(jobRows.map((r) => [r.status, Number(r.total)]));
      const appCountMap = Object.fromEntries(appRows.map((r) => [r.status, Number(r.total)]));

      const activeJobs = jobCountMap.published ?? 0;
      const draftJobs = jobCountMap.draft ?? 0;
      const closedJobs = jobCountMap.closed ?? 0;
      const totalJobs = activeJobs + draftJobs + closedJobs;

      const submitted = appCountMap.submitted ?? 0;
      const reviewed = appCountMap.reviewed ?? 0;
      const nextStage = appCountMap.next_stage ?? 0;
      const accepted = appCountMap.accepted ?? 0;
      const rejected = appCountMap.rejected ?? 0;
      const totalApplicants = submitted + reviewed + nextStage + accepted + rejected;

      return res.json(
        successResponse("Dashboard summary fetched successfully", {
          totalJobs,
          activeJobs,
          draftJobs,
          closedJobs,
          totalApplicants,
          pendingReviews: submitted,
          totalAccepted: accepted,
          pipeline: {
            submitted,
            reviewed,
            nextStage,
            accepted,
            rejected
          }
        })
      );
    } catch (error) {
      return next(error);
    }
  }
);
