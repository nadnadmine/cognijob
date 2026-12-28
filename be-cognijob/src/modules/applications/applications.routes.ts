// src/modules/applications/applications.routes.ts
import { and, asc, count, desc, eq, ilike } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db, schema } from "../../db/index.js";
import {
  APPLICANT_STATUS_MAP,
  APPLICANT_STATUS_MESSAGE_MAP,
  assertValidStatusTransition
} from "../../lib/applicant-status.js";
import { successResponse } from "../../lib/api-response.js";
import { HttpError } from "../../lib/http-error.js";
import { createNotification } from "../../lib/notification.service.js";
import { ensureRecruiterCanAccessJob } from "../../lib/access.js";
import { normalizeStoredFileUrl } from "../../lib/storage.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { validate } from "../../middlewares/validate.js";
import type { RecruiterApplicationStatus } from "../../db/schema.js";

export const applicationRouter = Router();
export const jobApplicantsRouter = Router();

// ─── Helpers ──────────────────────────────────────────────────────────────────

export const getCandidateAlias = (applicationId: string) =>
  `Kandidat #${applicationId.slice(0, 6).toUpperCase()}`;

const formatApplicantIdentity = (row: {
  applicationId: string;
  isAnonymous: boolean;
  isIdentityRevealed: boolean;
  identityRevealedAt: Date | null;
  userId: string;
  userName: string | null;
  userEmail: string | null;
  userPhotoUrl: string | null;
  userLocation?: string | null;
  userWhatsappNumber?: string | null;
}) => {
  const candidateAlias = getCandidateAlias(row.applicationId);
  const shouldMask = row.isAnonymous && !row.isIdentityRevealed;

  if (shouldMask) {
    return {
      candidateAlias,
      isAnonymous: row.isAnonymous,
      isIdentityRevealed: row.isIdentityRevealed,
      identityRevealedAt: row.identityRevealedAt,
      userId: null,
      name: candidateAlias,
      email: "hidden@cognijob.com",
      photoUrl: null,
      location: null,
      whatsappNumber: null,
      gender: null,
      age: null
    };
  }

  return {
    candidateAlias,
    isAnonymous: row.isAnonymous,
    isIdentityRevealed: row.isIdentityRevealed,
    identityRevealedAt: row.identityRevealedAt,
    userId: row.userId,
    name: row.userName ?? candidateAlias,
    email: row.userEmail,
    photoUrl: row.userPhotoUrl,
    location: row.userLocation ?? null,
    whatsappNumber: row.userWhatsappNumber ?? null,
    gender: null,
    age: null
  };
};

// ─── Schemas ──────────────────────────────────────────────────────────────────

const applyJobSchema = z.object({
  jobId: z.uuid("jobId must be a valid UUID"),
  isAnonymous: z.boolean().default(true),
  cvUrl: z.url("cvUrl must be a valid URL")
});

const applicationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(["submitted", "reviewed", "next_stage", "accepted", "rejected"])
    .optional(),
  sort: z.enum(["applied_at", "updated_at"]).default("applied_at"),
  order: z.enum(["asc", "desc"]).default("desc")
});

const applicantListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(["submitted", "reviewed", "next_stage", "accepted", "rejected"])
    .optional(),
  search: z.string().optional(),
  sort: z.enum(["appliedAt", "applied_at"]).default("appliedAt"),
  order: z.enum(["asc", "desc"]).default("desc")
});

const updateStatusSchema = z.object({
  status: z.enum(["reviewed", "next_stage", "accepted", "rejected"])
});

const applicationParamsSchema = z.object({ id: z.uuid() });
const applicationDetailParamsSchema = z.object({ applicationId: z.uuid() });
const jobApplicantsParamsSchema = z.object({ jobId: z.uuid() });
const allRecruiterApplicationStatuses: RecruiterApplicationStatus[] = [
  "submitted",
  "reviewed",
  "next_stage",
  "accepted",
  "rejected"
];

// ─── POST /applications ───────────────────────────────────────────────────────
applicationRouter.post(
  "/",
  authenticate,
  authorize("job_seeker"),
  validate({ body: applyJobSchema }),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;
      const { jobId, isAnonymous, cvUrl } = req.body as z.infer<typeof applyJobSchema>;

      // 1. Cek job ada dan published
      const [job] = await db
        .select()
        .from(schema.jobListings)
        .where(eq(schema.jobListings.jobId, jobId));

      if (!job) throw new HttpError(404, "Job not found");
      if (job.status !== "published") {
        throw new HttpError(400, "This job is not accepting applications");
      }
      if (job.expiresAt && job.expiresAt < new Date()) {
        throw new HttpError(400, "This job posting has expired");
      }

      // 2. Prevent duplicate
      const [existing] = await db
        .select({ applicationId: schema.jobApplications.applicationId })
        .from(schema.jobApplications)
        .where(
          and(
            eq(schema.jobApplications.jobId, jobId),
            eq(schema.jobApplications.userId, userId)
          )
        );

      if (existing) throw new HttpError(409, "You have already applied to this job");

      // 3. Insert Application
      const [application] = await db
        .insert(schema.jobApplications)
        .values({
          jobId,
          userId,
          isAnonymous,
          isIdentityRevealed: !isAnonymous,
          identityRevealedAt: !isAnonymous ? new Date() : null,
          cvUrl,
          recruiterStatus: "submitted"
        })
        .returning();

      // 4. Notifikasi ke job seeker
      await createNotification({
        userId,
        type: "application_status",
        title: "Lamaran Berhasil Dikirim",
        body: `Lamaranmu untuk posisi "${job.title}" telah berhasil dikirim secara ${isAnonymous ? "anonim" : "terbuka"}.`,
        referenceId: application.applicationId
      });

      // 5. Notifikasi ke seluruh Recruiter perusahaan
      const recruiterMemberships = await db
        .select({ userId: schema.companyRecruiters.userId })
        .from(schema.companyRecruiters)
        .where(eq(schema.companyRecruiters.companyId, job.companyId));

      await Promise.all(
        recruiterMemberships.map((recruiter) =>
          createNotification({
            userId: recruiter.userId,
            type: "new_applicant",
            title: "Pelamar Baru Masuk",
            body: `Ada pelamar baru (${getCandidateAlias(application.applicationId)}) untuk lowongan "${job.title}".`,
            referenceId: application.applicationId
          })
        )
      );

      return res
        .status(201)
        .json(successResponse("Application submitted successfully", application));
    } catch (error) {
      return next(error);
    }
  }
);

// ─── GET /applications ────────────────────────────────────────────────────────
applicationRouter.get(
  "/",
  authenticate,
  authorize("job_seeker"),
  validate({ query: applicationQuerySchema }),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;
      const { page, limit, status, sort, order } =
        req.query as unknown as z.infer<typeof applicationQuerySchema>;
      const offset = (page - 1) * limit;

      const filters = [
        eq(schema.jobApplications.userId, userId),
        status ? eq(schema.jobApplications.recruiterStatus, status) : undefined
      ].filter((f): f is NonNullable<typeof f> => Boolean(f));

      const whereClause = and(...filters);
      const sortCol =
        sort === "updated_at"
          ? schema.jobApplications.updatedAt
          : schema.jobApplications.appliedAt;
      const orderDir = order === "asc" ? asc(sortCol) : desc(sortCol);

      const [rows, [{ total }]] = await Promise.all([
        db
          .select({
            applicationId: schema.jobApplications.applicationId,
            jobId: schema.jobApplications.jobId,
            isAnonymous: schema.jobApplications.isAnonymous,
            isIdentityRevealed: schema.jobApplications.isIdentityRevealed,
            identityRevealedAt: schema.jobApplications.identityRevealedAt,
            cvUrl: schema.jobApplications.cvUrl,
            recruiterStatus: schema.jobApplications.recruiterStatus,
            appliedAt: schema.jobApplications.appliedAt,
            updatedAt: schema.jobApplications.updatedAt,
            jobTitle: schema.jobListings.title,
            jobLocation: schema.jobListings.location,
            jobEmploymentType: schema.jobListings.employmentType,
            companyName: schema.companies.companyName,
            companyId: schema.companies.companyId,
            companyLogoUrl: schema.companies.logoUrl
          })
          .from(schema.jobApplications)
          .innerJoin(
            schema.jobListings,
            eq(schema.jobApplications.jobId, schema.jobListings.jobId)
          )
          .innerJoin(
            schema.companies,
            eq(schema.jobListings.companyId, schema.companies.companyId)
          )
          .where(whereClause)
          .orderBy(orderDir)
          .limit(limit)
          .offset(offset),

        db
          .select({ total: count() })
          .from(schema.jobApplications)
          .where(whereClause)
      ]);

      const applications = rows.map((r) => ({
        ...r,
        cvUrl: normalizeStoredFileUrl(r.cvUrl, req),
        companyLogoUrl: normalizeStoredFileUrl(r.companyLogoUrl, req),
        applicantStatus: APPLICANT_STATUS_MAP[r.recruiterStatus],
        contextMessage: APPLICANT_STATUS_MESSAGE_MAP[r.recruiterStatus]
      }));

      const totalPages = Math.ceil(Number(total) / limit);

      return res.json(
        successResponse("Applications fetched successfully", {
          applications,
          pagination: {
            page,
            limit,
            total: Number(total),
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1
          }
        })
      );
    } catch (error) {
      return next(error);
    }
  }
);

// ─── GET /applications/:id/status ─────────────────────────────────────────────
applicationRouter.get(
  "/:id/status",
  authenticate,
  authorize("job_seeker"),
  validate({ params: applicationParamsSchema }),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;
      const { id } = req.params as { id: string };

      const [application] = await db
        .select({
          applicationId: schema.jobApplications.applicationId,
          jobId: schema.jobApplications.jobId,
          isAnonymous: schema.jobApplications.isAnonymous,
          isIdentityRevealed: schema.jobApplications.isIdentityRevealed,
          identityRevealedAt: schema.jobApplications.identityRevealedAt,
          recruiterStatus: schema.jobApplications.recruiterStatus,
          appliedAt: schema.jobApplications.appliedAt,
          updatedAt: schema.jobApplications.updatedAt,
          jobTitle: schema.jobListings.title,
          companyName: schema.companies.companyName,
          expiresAt: schema.jobListings.expiresAt
        })
        .from(schema.jobApplications)
        .innerJoin(
          schema.jobListings,
          eq(schema.jobApplications.jobId, schema.jobListings.jobId)
        )
        .innerJoin(
          schema.companies,
          eq(schema.jobListings.companyId, schema.companies.companyId)
        )
        .where(
          and(
            eq(schema.jobApplications.applicationId, id),
            eq(schema.jobApplications.userId, userId)
          )
        );

      if (!application) throw new HttpError(404, "Application not found");

      return res.json(
        successResponse("Application status fetched", {
          ...application,
          applicantStatus: APPLICANT_STATUS_MAP[application.recruiterStatus],
          contextMessage: APPLICANT_STATUS_MESSAGE_MAP[application.recruiterStatus]
        })
      );
    } catch (error) {
      return next(error);
    }
  }
);

// ─── PATCH /applications/:id/reveal-identity (Job Seeker Consent) ─────────────
applicationRouter.patch(
  "/:id/reveal-identity",
  authenticate,
  authorize("job_seeker"),
  validate({ params: applicationParamsSchema }),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;
      const { id } = req.params as { id: string };

      const [application] = await db
        .select({
          applicationId: schema.jobApplications.applicationId,
          jobId: schema.jobApplications.jobId,
          userId: schema.jobApplications.userId,
          recruiterStatus: schema.jobApplications.recruiterStatus,
          isIdentityRevealed: schema.jobApplications.isIdentityRevealed,
          jobTitle: schema.jobListings.title,
          companyId: schema.jobListings.companyId
        })
        .from(schema.jobApplications)
        .innerJoin(
          schema.jobListings,
          eq(schema.jobApplications.jobId, schema.jobListings.jobId)
        )
        .where(
          and(
            eq(schema.jobApplications.applicationId, id),
            eq(schema.jobApplications.userId, userId)
          )
        );

      if (!application) throw new HttpError(404, "Application not found");

      if (!["next_stage", "accepted"].includes(application.recruiterStatus)) {
        throw new HttpError(
          400,
          "Identitas hanya dapat dibuka setelah lamaran lolos ke tahap Next Stage atau Accepted"
        );
      }

      if (application.isIdentityRevealed) {
        return res.json(
          successResponse("Identity is already revealed", {
            applicationId: application.applicationId,
            isIdentityRevealed: true
          })
        );
      }

      const now = new Date();
      const [updated] = await db
        .update(schema.jobApplications)
        .set({
          isIdentityRevealed: true,
          identityRevealedAt: now,
          updatedAt: now
        })
        .where(eq(schema.jobApplications.applicationId, id))
        .returning();

      const recruiters = await db
        .select({ userId: schema.companyRecruiters.userId })
        .from(schema.companyRecruiters)
        .where(eq(schema.companyRecruiters.companyId, application.companyId));

      await Promise.all(
        recruiters.map((r) =>
          createNotification({
            userId: r.userId,
            type: "application_status",
            title: "Identitas Kandidat Dibuka",
            body: `${getCandidateAlias(id)} telah menyetujui pembukaan identitas untuk lowongan "${application.jobTitle ?? "lowongan"}".`,
            referenceId: id
          })
        )
      );

      return res.json(
        successResponse("Identitas berhasil dibuka untuk recruiter", {
          applicationId: updated.applicationId,
          isIdentityRevealed: updated.isIdentityRevealed,
          identityRevealedAt: updated.identityRevealedAt
        })
      );
    } catch (error) {
      return next(error);
    }
  }
);

// ─── GET /jobs/:jobId/applications/summary ────────────────────────────────────
jobApplicantsRouter.get(
  "/:jobId/applications/summary",
  authenticate,
  authorize("recruiter"),
  validate({ params: jobApplicantsParamsSchema }),
  async (req, res, next) => {
    try {
      const { jobId } = req.params as { jobId: string };

      await ensureRecruiterCanAccessJob(req.user!.userId, jobId);

      const rows = await db
        .select({
          status: schema.jobApplications.recruiterStatus,
          count: count()
        })
        .from(schema.jobApplications)
        .where(eq(schema.jobApplications.jobId, jobId))
        .groupBy(schema.jobApplications.recruiterStatus);

      const countMap = Object.fromEntries(rows.map((row) => [row.status, Number(row.count)]));
      const byStatus = Object.fromEntries(
        allRecruiterApplicationStatuses.map((status) => [status, countMap[status] ?? 0])
      );
      const total = rows.reduce((sum, row) => sum + Number(row.count), 0);

      return res.json(
        successResponse("Applicant summary fetched successfully", {
          total,
          byStatus
        })
      );
    } catch (error) {
      return next(error);
    }
  }
);

// ─── Shared Recruiter Applicant List Handler ──────────────────────────────────
const listJobApplicantsHandler = (responseKey: "applications" | "applicants") => {
  return async (
    req: Parameters<Parameters<typeof jobApplicantsRouter.get>[1]>[0],
    res: Parameters<Parameters<typeof jobApplicantsRouter.get>[1]>[1],
    next: Parameters<Parameters<typeof jobApplicantsRouter.get>[1]>[2]
  ) => {
    try {
      const { jobId } = req.params as { jobId: string };
      const { page, limit, status, search, order } =
        req.query as unknown as z.infer<typeof applicantListQuerySchema>;
      const offset = (page - 1) * limit;

      await ensureRecruiterCanAccessJob(req.user!.userId, jobId);

      const filters = [
        eq(schema.jobApplications.jobId, jobId),
        status ? eq(schema.jobApplications.recruiterStatus, status) : undefined,
        search ? ilike(schema.jobSeekerProfiles.skills, `%${search}%`) : undefined
      ].filter((f): f is NonNullable<typeof f> => Boolean(f));

      const whereClause = and(...filters);
      const orderDir =
        order === "asc"
          ? asc(schema.jobApplications.appliedAt)
          : desc(schema.jobApplications.appliedAt);

      const [rows, [{ total }]] = await Promise.all([
        db
          .select({
            applicationId: schema.jobApplications.applicationId,
            jobId: schema.jobApplications.jobId,
            isAnonymous: schema.jobApplications.isAnonymous,
            isIdentityRevealed: schema.jobApplications.isIdentityRevealed,
            identityRevealedAt: schema.jobApplications.identityRevealedAt,
            recruiterStatus: schema.jobApplications.recruiterStatus,
            cvUrl: schema.jobApplications.cvUrl,
            appliedAt: schema.jobApplications.appliedAt,
            updatedAt: schema.jobApplications.updatedAt,
            skills: schema.jobSeekerProfiles.skills,
            workExperience: schema.jobSeekerProfiles.workExperience,
            portfolioLink: schema.jobSeekerProfiles.portfolioLink,
            awards: schema.jobSeekerProfiles.awards,
            organizationExperience: schema.jobSeekerProfiles.organizationExperience,
            interests: schema.jobSeekerProfiles.interests,
            profileCompleteness: schema.jobSeekerProfiles.profileCompleteness,
            userId: schema.jobApplications.userId,
            userName: schema.users.name,
            userEmail: schema.users.email,
            userPhotoUrl: schema.users.photoUrl,
            userLocation: schema.users.location,
            userWhatsappNumber: schema.users.whatsappNumber
          })
          .from(schema.jobApplications)
          .leftJoin(
            schema.jobSeekerProfiles,
            eq(schema.jobApplications.userId, schema.jobSeekerProfiles.userId)
          )
          .leftJoin(schema.users, eq(schema.jobApplications.userId, schema.users.userId))
          .where(whereClause)
          .orderBy(orderDir)
          .limit(limit)
          .offset(offset),

        db
          .select({ total: count() })
          .from(schema.jobApplications)
          .leftJoin(
            schema.jobSeekerProfiles,
            eq(schema.jobApplications.userId, schema.jobSeekerProfiles.userId)
          )
          .where(whereClause)
      ]);

      const items = rows.map((row) => ({
        applicationId: row.applicationId,
        jobId: row.jobId,
        recruiterStatus: row.recruiterStatus,
        cvUrl: normalizeStoredFileUrl(row.cvUrl, req),
        appliedAt: row.appliedAt,
        updatedAt: row.updatedAt,
        skills: row.skills,
        workExperience: row.workExperience,
        portfolioLink: row.portfolioLink,
        awards: row.awards,
        organizationExperience: row.organizationExperience,
        interests: row.interests,
        profileCompleteness: row.profileCompleteness,
        ...formatApplicantIdentity(row)
      }));

      const totalPages = Math.ceil(Number(total) / limit);

      return res.json(
        successResponse(
          responseKey === "applicants"
            ? "Applicants fetched successfully"
            : "Applications fetched successfully",
          {
            [responseKey]: items,
            pagination: {
              page,
              limit,
              total: Number(total),
              totalPages,
              hasNext: page < totalPages,
              hasPrev: page > 1
            }
          }
        )
      );
    } catch (error) {
      return next(error);
    }
  };
};

// ─── GET /jobs/:jobId/applications ────────────────────────────────────────────
jobApplicantsRouter.get(
  "/:jobId/applications",
  authenticate,
  authorize("recruiter"),
  validate({ params: jobApplicantsParamsSchema, query: applicantListQuerySchema }),
  listJobApplicantsHandler("applications")
);

// ─── GET /jobs/:jobId/applicants ──────────────────────────────────────────────
jobApplicantsRouter.get(
  "/:jobId/applicants",
  authenticate,
  authorize("recruiter"),
  validate({ params: jobApplicantsParamsSchema, query: applicantListQuerySchema }),
  listJobApplicantsHandler("applicants")
);

// ─── Shared Recruiter Application Detail Handler ──────────────────────────────
const getRecruiterApplicationDetail = async (
  applicationId: string,
  recruiterUserId: string,
  req: Parameters<Parameters<typeof applicationRouter.get>[1]>[0]
) => {
  const [row] = await db
    .select({
      applicationId: schema.jobApplications.applicationId,
      jobId: schema.jobApplications.jobId,
      isAnonymous: schema.jobApplications.isAnonymous,
      isIdentityRevealed: schema.jobApplications.isIdentityRevealed,
      identityRevealedAt: schema.jobApplications.identityRevealedAt,
      recruiterStatus: schema.jobApplications.recruiterStatus,
      cvUrl: schema.jobApplications.cvUrl,
      appliedAt: schema.jobApplications.appliedAt,
      updatedAt: schema.jobApplications.updatedAt,
      skills: schema.jobSeekerProfiles.skills,
      workExperience: schema.jobSeekerProfiles.workExperience,
      portfolioLink: schema.jobSeekerProfiles.portfolioLink,
      awards: schema.jobSeekerProfiles.awards,
      organizationExperience: schema.jobSeekerProfiles.organizationExperience,
      interests: schema.jobSeekerProfiles.interests,
      profileCompleteness: schema.jobSeekerProfiles.profileCompleteness,
      profileCvUrl: schema.jobSeekerProfiles.cvUrl,
      cvFileName: schema.jobSeekerProfiles.cvFileName,
      cvFileSize: schema.jobSeekerProfiles.cvFileSize,
      cvMimeType: schema.jobSeekerProfiles.cvMimeType,
      cvUploadedAt: schema.jobSeekerProfiles.cvUploadedAt,
      userId: schema.jobApplications.userId,
      userName: schema.users.name,
      userEmail: schema.users.email,
      userPhotoUrl: schema.users.photoUrl,
      userLocation: schema.users.location,
      userWhatsappNumber: schema.users.whatsappNumber,
      jobTitle: schema.jobListings.title,
      companyId: schema.jobListings.companyId
    })
    .from(schema.jobApplications)
    .leftJoin(
      schema.jobSeekerProfiles,
      eq(schema.jobApplications.userId, schema.jobSeekerProfiles.userId)
    )
    .leftJoin(schema.users, eq(schema.jobApplications.userId, schema.users.userId))
    .innerJoin(
      schema.jobListings,
      eq(schema.jobApplications.jobId, schema.jobListings.jobId)
    )
    .where(eq(schema.jobApplications.applicationId, applicationId));

  if (!row) throw new HttpError(404, "Application not found");

  await ensureRecruiterCanAccessJob(recruiterUserId, row.jobId);

  return {
    applicationId: row.applicationId,
    jobId: row.jobId,
    jobTitle: row.jobTitle,
    recruiterStatus: row.recruiterStatus,
    cvUrl: normalizeStoredFileUrl(row.cvUrl, req),
    appliedAt: row.appliedAt,
    updatedAt: row.updatedAt,
    skills: row.skills,
    workExperience: row.workExperience,
    portfolioLink: row.portfolioLink,
    awards: row.awards,
    organizationExperience: row.organizationExperience,
    interests: row.interests,
    profileCompleteness: row.profileCompleteness,
    profileCvUrl: normalizeStoredFileUrl(row.profileCvUrl, req),
    cvFileName: row.cvFileName,
    cvFileSize: row.cvFileSize,
    cvMimeType: row.cvMimeType,
    cvUploadedAt: row.cvUploadedAt,
    ...formatApplicantIdentity(row)
  };
};

// ─── GET /applications/:applicationId/detail ──────────────────────────────────
applicationRouter.get(
  "/:applicationId/detail",
  authenticate,
  authorize("recruiter"),
  validate({ params: applicationDetailParamsSchema }),
  async (req, res, next) => {
    try {
      const { applicationId } = req.params as { applicationId: string };
      const detail = await getRecruiterApplicationDetail(applicationId, req.user!.userId, req);
      return res.json(successResponse("Application detail fetched successfully", detail));
    } catch (error) {
      return next(error);
    }
  }
);

// ─── GET /applications/:id ────────────────────────────────────────────────────
applicationRouter.get(
  "/:id",
  authenticate,
  authorize("recruiter"),
  validate({ params: applicationParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const detail = await getRecruiterApplicationDetail(id, req.user!.userId, req);
      return res.json(successResponse("Application fetched successfully", detail));
    } catch (error) {
      return next(error);
    }
  }
);

// ─── PATCH /applications/:id/status ──────────────────────────────────────────
applicationRouter.patch(
  "/:id/status",
  authenticate,
  authorize("recruiter"),
  validate({ params: applicationParamsSchema, body: updateStatusSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const { status: newStatus } = req.body as z.infer<typeof updateStatusSchema>;

      const [application] = await db
        .select()
        .from(schema.jobApplications)
        .where(eq(schema.jobApplications.applicationId, id));

      if (!application) throw new HttpError(404, "Application not found");

      await ensureRecruiterCanAccessJob(req.user!.userId, application.jobId);

      assertValidStatusTransition(
        application.recruiterStatus as RecruiterApplicationStatus,
        newStatus as RecruiterApplicationStatus
      );

      const [updated] = await db
        .update(schema.jobApplications)
        .set({ recruiterStatus: newStatus as RecruiterApplicationStatus, updatedAt: new Date() })
        .where(eq(schema.jobApplications.applicationId, id))
        .returning();

      const [job] = await db
        .select({ title: schema.jobListings.title })
        .from(schema.jobListings)
        .where(eq(schema.jobListings.jobId, application.jobId));

      const statusBody =
        newStatus === "next_stage" && application.isAnonymous && !application.isIdentityRevealed
          ? `Selamat! Lamaranmu untuk "${job?.title ?? "posisi ini"}" lanjut ke tahap Next Stage. Buka halaman Applicant Status untuk menyetujui pembukaan identitasmu.`
          : `Status lamaranmu untuk "${job?.title ?? "posisi ini"}" telah diperbarui menjadi: ${APPLICANT_STATUS_MAP[newStatus as RecruiterApplicationStatus]}.`;

      await createNotification({
        userId: application.userId,
        type: "application_status",
        title: "Status Lamaran Diperbarui",
        body: statusBody,
        referenceId: id
      });

      return res.json(
        successResponse("Application status updated", {
          applicationId: updated.applicationId,
          recruiterStatus: updated.recruiterStatus,
          applicantStatus: APPLICANT_STATUS_MAP[updated.recruiterStatus],
          updatedAt: updated.updatedAt
        })
      );
    } catch (error) {
      return next(error);
    }
  }
);
