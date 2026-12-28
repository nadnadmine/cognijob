import cors from "cors";
import express, { Router } from "express";
import helmet from "helmet";
import pinoHttpModule from "pino-http";
import swaggerUi from "swagger-ui-express";
import { logger } from "./lib/logger.js";
import { swaggerSpec } from "./lib/swagger.js";
import { errorHandler } from "./middlewares/error-handler.js";

// ── Modules ───────────────────────────────────────────────────────────────────
import { authRouter } from "./modules/auth/auth.routes.js";
import { userRouter } from "./modules/users/users.routes.js";
import { jobRouter } from "./modules/jobs/jobs.routes.js";
import { recommendedJobRouter } from "./modules/jobs/recommended-jobs.routes.js";
import { publicJobRouter } from "./modules/jobs/public-jobs.routes.js";
import { publicStatsRouter } from "./modules/stats/public-stats.routes.js";
import { applicationSummaryRouter } from "./modules/applications/application-summary.routes.js";
import {
  applicationRouter,
  jobApplicantsRouter
} from "./modules/applications/applications.routes.js";
import { bookmarkRouter } from "./modules/bookmarks/bookmarks.routes.js";
import { companyRouter } from "./modules/companies/companies.routes.js";
import { ratingRouter } from "./modules/ratings/ratings.routes.js";
import { notificationRouter } from "./modules/notifications/notifications.routes.js";
import { conversationRouter } from "./modules/messages/conversations.routes.js";
import { filesRouter } from "./modules/files/files.routes.js";

export const app = express();
const pinoHttp = pinoHttpModule.default ?? pinoHttpModule;

// ── Global middleware ─────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(pinoHttp({ logger }));

// ── API Router (di-mount di /api untuk monorepo Vercel & / untuk backward-compat) ──
const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({ success: true, message: "Cognijob API is running" });
});

apiRouter.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Auth
apiRouter.use("/auth", authRouter);

// Users & profile
apiRouter.use("/users", userRouter);

// Jobs — recruiter CRUD
apiRouter.use("/jobs", jobApplicantsRouter);
apiRouter.use("/jobs", jobRouter);

// Public jobs ("recommended" sebelum "/:id")
apiRouter.use("/public/jobs/recommended", recommendedJobRouter);
apiRouter.use("/public/jobs", publicJobRouter);
apiRouter.use("/public/stats", publicStatsRouter);

// Applications ("summary" sebelum "/:id")
apiRouter.use("/applications/summary", applicationSummaryRouter);
apiRouter.use("/applications", applicationRouter);

// Bookmarks
apiRouter.use("/bookmarks", bookmarkRouter);

// Companies & follows
apiRouter.use("/", companyRouter);

// Ratings (POST /ratings & GET /companies/:id/ratings)
apiRouter.use("/", ratingRouter);

// Notifications
apiRouter.use("/notifications", notificationRouter);

// Messages & conversations
apiRouter.use("/conversations", conversationRouter);

// Stored files fallback (Neon Postgres storage)
apiRouter.use("/files", filesRouter);

// Mount di /api terlebih dahulu (untuk single-repo fullstack Vercel), lalu di /
app.use("/api", apiRouter);
app.use("/", apiRouter);

// ── Global error handler (harus paling bawah) ────────────────────────────────
app.use(errorHandler);
