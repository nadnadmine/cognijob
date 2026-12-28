import { and, eq, gt, lte } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import type { NotificationType } from "../db/schema.js";

interface CreateNotificationParams {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  referenceId?: string;
}

export const createNotification = async (params: CreateNotificationParams) => {
  try {
    const [notif] = await db
      .insert(schema.notifications)
      .values({
        userId: params.userId,
        type: params.type,
        title: params.title,
        body: params.body,
        referenceId: params.referenceId ?? null,
        isRead: false
      })
      .returning();

    return notif;
  } catch (err) {
    console.error("[NotificationService] DB Insert Failed:", err);
    return null;
  }
};

export const checkAndTriggerDeadlineReminders = async () => {
  try {
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

    const now = new Date();

    const expiringJobs = await db
      .select({
        jobId: schema.jobListings.jobId,
        title: schema.jobListings.title,
        expiresAt: schema.jobListings.expiresAt
      })
      .from(schema.jobListings)
      .where(
        and(
          eq(schema.jobListings.status, "published"),
          lte(schema.jobListings.expiresAt, threeDaysFromNow),
          gt(schema.jobListings.expiresAt, now)
        )
      );

    for (const job of expiringJobs) {
      const applicants = await db
        .select({ userId: schema.jobApplications.userId })
        .from(schema.jobApplications)
        .where(eq(schema.jobApplications.jobId, job.jobId));

      for (const applicant of applicants) {
        const [alreadySent] = await db
          .select({ notificationId: schema.notifications.notificationId })
          .from(schema.notifications)
          .where(
            and(
              eq(schema.notifications.userId, applicant.userId),
              eq(schema.notifications.type, "deadline_reminder"),
              eq(schema.notifications.referenceId, job.jobId)
            )
          )
          .limit(1);

        if (!alreadySent) {
          await createNotification({
            userId: applicant.userId,
            type: "deadline_reminder",
            title: "Job Deadline Approaching",
            body: `Lowongan "${job.title}" akan segera ditutup dalam 3 hari!`,
            referenceId: job.jobId
          });
        }
      }
    }
  } catch (err) {
    console.error("[NotificationService] Deadline Reminder Failed:", err);
  }
};
