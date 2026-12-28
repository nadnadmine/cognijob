// src/modules/messages/conversations.routes.ts
// Endpoint untuk fitur pesan/chat antara job seeker dan recruiter.
//
// Sebuah conversation terikat ke 1 application (1-to-1 mapping).
// Recruiter dapat membuka conversation bahkan saat kandidat masih anonim (Phase 1/2).
// Semua recruiter dalam perusahaan yang sama dapat mengakses conversation lowongan perusahaannya.
//
// Routes:
//   GET    /conversations                              → Daftar semua conversation user
//   GET    /conversations/:id                          → Detail conversation + pesan-pesannya (paginated)
//   POST   /conversations/:id/messages                 → Kirim pesan baru
//   PATCH  /conversations/:id/read                     → Tandai conversation sebagai sudah dibaca
//   POST   /conversations/applications/:applicationId  → Buka atau ambil conversation (recruiter only)

import { and, asc, count, desc, eq, isNull } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db, schema } from "../../db/index.js";
import { ensureRecruiterCompanyMembership } from "../../lib/access.js";
import { successResponse } from "../../lib/api-response.js";
import { HttpError } from "../../lib/http-error.js";
import { createNotification } from "../../lib/notification.service.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { validate } from "../../middlewares/validate.js";
import { getCandidateAlias } from "../applications/applications.routes.js";

export const conversationRouter = Router();

// ─── Schemas ──────────────────────────────────────────────────────────────────

const conversationIdParamsSchema = z.object({
  id: z.string().uuid("id must be a valid UUID")
});

const applicationIdParamsSchema = z.object({
  applicationId: z.string().uuid("applicationId must be a valid UUID")
});

const sendMessageSchema = z.object({
  body: z.string().trim().min(1, "Message body cannot be empty").max(2000)
});

const messagesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50)
});

// ─── Helper: pastikan user punya akses ke conversation ini ───────────────────
async function ensureConversationAccess(conversationId: string, userId: string, role: string) {
  const [conv] = await db
    .select({
      conversationId: schema.conversations.conversationId,
      applicationId: schema.conversations.applicationId,
      jobId: schema.conversations.jobId,
      jobSeekerId: schema.conversations.jobSeekerId,
      recruiterId: schema.conversations.recruiterId,
      lastMessageAt: schema.conversations.lastMessageAt,
      lastMessagePreview: schema.conversations.lastMessagePreview,
      unreadBySeeker: schema.conversations.unreadBySeeker,
      unreadByRecruiter: schema.conversations.unreadByRecruiter,
      createdAt: schema.conversations.createdAt,
      companyId: schema.jobListings.companyId,
      jobTitle: schema.jobListings.title,
      isAnonymous: schema.jobApplications.isAnonymous,
      isIdentityRevealed: schema.jobApplications.isIdentityRevealed
    })
    .from(schema.conversations)
    .innerJoin(schema.jobListings, eq(schema.conversations.jobId, schema.jobListings.jobId))
    .innerJoin(
      schema.jobApplications,
      eq(schema.conversations.applicationId, schema.jobApplications.applicationId)
    )
    .where(eq(schema.conversations.conversationId, conversationId));

  if (!conv) throw new HttpError(404, "Conversation not found");

  if (role === "job_seeker") {
    if (conv.jobSeekerId !== userId) {
      throw new HttpError(403, "You do not have access to this conversation");
    }
    return conv;
  }

  // Recruiter: bisa diakses jika pemilik langsung atau anggota perusahaan yang sama
  if (conv.recruiterId === userId) {
    return conv;
  }

  const [membership] = await db
    .select({ companyId: schema.companyRecruiters.companyId })
    .from(schema.companyRecruiters)
    .where(
      and(
        eq(schema.companyRecruiters.userId, userId),
        eq(schema.companyRecruiters.companyId, conv.companyId)
      )
    );

  if (!membership) {
    throw new HttpError(403, "You do not have access to this conversation");
  }

  return conv;
}

// ─── POST /conversations/applications/:applicationId ─────────────────────────
conversationRouter.post(
  "/applications/:applicationId",
  authenticate,
  validate({ params: applicationIdParamsSchema }),
  async (req, res, next) => {
    try {
      const recruiterId = req.user!.userId;
      const { applicationId } = req.params as { applicationId: string };

      if (req.user!.role !== "recruiter") {
        throw new HttpError(403, "Only recruiters can open conversations");
      }

      const [application] = await db
        .select({
          applicationId: schema.jobApplications.applicationId,
          jobId: schema.jobApplications.jobId,
          userId: schema.jobApplications.userId,
          jobTitle: schema.jobListings.title,
          companyId: schema.jobListings.companyId
        })
        .from(schema.jobApplications)
        .innerJoin(
          schema.jobListings,
          eq(schema.jobApplications.jobId, schema.jobListings.jobId)
        )
        .where(eq(schema.jobApplications.applicationId, applicationId));

      if (!application) throw new HttpError(404, "Application not found");

      const [membership] = await db
        .select({ companyId: schema.companyRecruiters.companyId })
        .from(schema.companyRecruiters)
        .where(eq(schema.companyRecruiters.userId, recruiterId));

      if (!membership || membership.companyId !== application.companyId) {
        throw new HttpError(403, "You do not have access to this application");
      }

      // Idempotent: jika sudah ada conversation untuk application ini, kembalikan langsung
      const [existing] = await db
        .select()
        .from(schema.conversations)
        .where(eq(schema.conversations.applicationId, applicationId));

      if (existing) {
        return res
          .status(200)
          .json(successResponse("Conversation already exists", existing));
      }

      const [conversation] = await db
        .insert(schema.conversations)
        .values({
          applicationId,
          jobId: application.jobId,
          jobSeekerId: application.userId,
          recruiterId
        })
        .returning();

      await createNotification({
        userId: application.userId,
        type: "new_message",
        title: "Recruiter ingin berbicara",
        body: `Recruiter dari "${application.jobTitle ?? "sebuah perusahaan"}" membuka percakapan denganmu.`,
        referenceId: conversation.conversationId
      });

      return res
        .status(201)
        .json(successResponse("Conversation opened successfully", conversation));
    } catch (error) {
      return next(error);
    }
  }
);

// ─── GET /conversations ───────────────────────────────────────────────────────
conversationRouter.get("/", authenticate, async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const role = req.user!.role;

    let whereClause;
    if (role === "job_seeker") {
      whereClause = eq(schema.conversations.jobSeekerId, userId);
    } else {
      const membership = await ensureRecruiterCompanyMembership(userId);
      whereClause = eq(schema.jobListings.companyId, membership.companyId);
    }

    const conversations = await db
      .select({
        conversationId: schema.conversations.conversationId,
        applicationId: schema.conversations.applicationId,
        jobId: schema.conversations.jobId,
        recruiterId: schema.conversations.recruiterId,
        lastMessageAt: schema.conversations.lastMessageAt,
        lastMessagePreview: schema.conversations.lastMessagePreview,
        unreadBySeeker: schema.conversations.unreadBySeeker,
        unreadByRecruiter: schema.conversations.unreadByRecruiter,
        createdAt: schema.conversations.createdAt,
        jobTitle: schema.jobListings.title,
        jobEmploymentType: schema.jobListings.employmentType,
        jobLocation: schema.jobListings.location,
        companyId: schema.companies.companyId,
        companyName: schema.companies.companyName,
        companyLogoUrl: schema.companies.logoUrl,
        jobSeekerId: schema.conversations.jobSeekerId,
        seekerName: schema.users.name,
        seekerPhotoUrl: schema.users.photoUrl,
        isAnonymous: schema.jobApplications.isAnonymous,
        isIdentityRevealed: schema.jobApplications.isIdentityRevealed
      })
      .from(schema.conversations)
      .innerJoin(schema.jobListings, eq(schema.conversations.jobId, schema.jobListings.jobId))
      .innerJoin(schema.companies, eq(schema.jobListings.companyId, schema.companies.companyId))
      .innerJoin(
        schema.jobApplications,
        eq(schema.conversations.applicationId, schema.jobApplications.applicationId)
      )
      .leftJoin(schema.users, eq(schema.conversations.jobSeekerId, schema.users.userId))
      .where(whereClause)
      .orderBy(desc(schema.conversations.lastMessageAt), desc(schema.conversations.createdAt));

    const result = conversations.map((c) => {
      const base = {
        conversationId: c.conversationId,
        applicationId: c.applicationId,
        jobId: c.jobId,
        recruiterId: c.recruiterId,
        jobTitle: c.jobTitle,
        jobEmploymentType: c.jobEmploymentType,
        jobLocation: c.jobLocation,
        companyId: c.companyId,
        companyName: c.companyName,
        companyLogoUrl: c.companyLogoUrl,
        lastMessageAt: c.lastMessageAt,
        lastMessagePreview: c.lastMessagePreview,
        createdAt: c.createdAt,
        unreadCount: role === "job_seeker" ? c.unreadBySeeker : c.unreadByRecruiter
      };

      if (role === "recruiter") {
        const shouldMask = c.isAnonymous && !c.isIdentityRevealed;
        const candidateAlias = getCandidateAlias(c.applicationId);
        return {
          ...base,
          candidateAlias,
          seekerId: shouldMask ? null : c.jobSeekerId,
          seekerName: shouldMask ? candidateAlias : (c.seekerName ?? candidateAlias),
          seekerPhoto: shouldMask ? null : c.seekerPhotoUrl,
          isAnonymous: c.isAnonymous,
          isIdentityRevealed: c.isIdentityRevealed
        };
      }

      return base;
    });

    return res.json(
      successResponse("Conversations fetched successfully", {
        conversations: result
      })
    );
  } catch (error) {
    return next(error);
  }
});

// ─── GET /conversations/:id ───────────────────────────────────────────────────
conversationRouter.get(
  "/:id",
  authenticate,
  validate({ params: conversationIdParamsSchema, query: messagesQuerySchema }),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;
      const role = req.user!.role;
      const { id } = req.params as { id: string };
      const { page, limit } = req.query as unknown as z.infer<typeof messagesQuerySchema>;
      const offset = (page - 1) * limit;

      const conv = await ensureConversationAccess(id, userId, role);

      const [rawMessages, [{ total }]] = await Promise.all([
        db
          .select({
            messageId: schema.messages.messageId,
            senderId: schema.messages.senderId,
            senderName: schema.users.name,
            body: schema.messages.body,
            isRead: schema.messages.isRead,
            createdAt: schema.messages.createdAt
          })
          .from(schema.messages)
          .leftJoin(schema.users, eq(schema.messages.senderId, schema.users.userId))
          .where(
            and(
              eq(schema.messages.conversationId, id),
              isNull(schema.messages.deletedAt)
            )
          )
          .orderBy(asc(schema.messages.createdAt))
          .limit(limit)
          .offset(offset),

        db
          .select({ total: count() })
          .from(schema.messages)
          .where(
            and(
              eq(schema.messages.conversationId, id),
              isNull(schema.messages.deletedAt)
            )
          )
      ]);

      const shouldMaskSeeker =
        role === "recruiter" && conv.isAnonymous && !conv.isIdentityRevealed;
      const candidateAlias = getCandidateAlias(conv.applicationId);

      const messages = rawMessages.map((m) => {
        const isFromSeeker = m.senderId === conv.jobSeekerId;
        return {
          messageId: m.messageId,
          senderId: shouldMaskSeeker && isFromSeeker ? "anonymous_candidate" : m.senderId,
          senderName: shouldMaskSeeker && isFromSeeker ? candidateAlias : m.senderName,
          isFromMe: m.senderId === userId,
          body: m.body,
          isRead: m.isRead,
          createdAt: m.createdAt
        };
      });

      const totalPages = Math.ceil(Number(total) / limit);

      return res.json(
        successResponse("Conversation fetched successfully", {
          conversation: {
            conversationId: conv.conversationId,
            applicationId: conv.applicationId,
            jobId: conv.jobId,
            jobTitle: conv.jobTitle,
            jobSeekerId: shouldMaskSeeker ? null : conv.jobSeekerId,
            recruiterId: conv.recruiterId,
            candidateAlias,
            isAnonymous: conv.isAnonymous,
            isIdentityRevealed: conv.isIdentityRevealed,
            lastMessageAt: conv.lastMessageAt,
            lastMessagePreview: conv.lastMessagePreview,
            createdAt: conv.createdAt
          },
          messages,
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

// ─── POST /conversations/:id/messages ─────────────────────────────────────────
conversationRouter.post(
  "/:id/messages",
  authenticate,
  validate({ params: conversationIdParamsSchema, body: sendMessageSchema }),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;
      const role = req.user!.role;
      const { id } = req.params as { id: string };
      const { body: messageBody } = req.body as z.infer<typeof sendMessageSchema>;

      const conv = await ensureConversationAccess(id, userId, role);

      const [message] = await db
        .insert(schema.messages)
        .values({
          conversationId: id,
          senderId: userId,
          body: messageBody
        })
        .returning();

      const isSeeker = userId === conv.jobSeekerId;
      const preview = messageBody.slice(0, 200);

      await db
        .update(schema.conversations)
        .set({
          lastMessageAt: message.createdAt,
          lastMessagePreview: preview,
          unreadBySeeker: isSeeker ? conv.unreadBySeeker : conv.unreadBySeeker + 1,
          unreadByRecruiter: isSeeker ? conv.unreadByRecruiter + 1 : conv.unreadByRecruiter
        })
        .where(eq(schema.conversations.conversationId, id));

      const recipientId = isSeeker ? conv.recruiterId : conv.jobSeekerId;

      await createNotification({
        userId: recipientId,
        type: "new_message",
        title: "Pesan baru",
        body: preview,
        referenceId: id
      });

      return res.status(201).json(
        successResponse("Message sent successfully", {
          ...message,
          isFromMe: true
        })
      );
    } catch (error) {
      return next(error);
    }
  }
);

// ─── PATCH /conversations/:id/read ───────────────────────────────────────────
conversationRouter.patch(
  "/:id/read",
  authenticate,
  validate({ params: conversationIdParamsSchema }),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;
      const role = req.user!.role;
      const { id } = req.params as { id: string };

      const conv = await ensureConversationAccess(id, userId, role);
      const isSeeker = userId === conv.jobSeekerId;

      await db
        .update(schema.conversations)
        .set(isSeeker ? { unreadBySeeker: 0 } : { unreadByRecruiter: 0 })
        .where(eq(schema.conversations.conversationId, id));

      await db
        .update(schema.messages)
        .set({ isRead: true })
        .where(
          and(
            eq(schema.messages.conversationId, id),
            eq(schema.messages.senderId, isSeeker ? conv.recruiterId : conv.jobSeekerId)
          )
        );

      return res.json(successResponse("Conversation marked as read"));
    } catch (error) {
      return next(error);
    }
  }
);
