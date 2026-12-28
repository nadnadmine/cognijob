import pino from "pino";
import { env } from "../config/env.js";

const usePrettyTransport =
  env.NODE_ENV === "development" &&
  process.env.VERCEL !== "1" &&
  process.env.IS_VERCEL_BUNDLE !== "true";

export const logger = pino({
  level: env.NODE_ENV === "development" ? "debug" : "info",
  transport: usePrettyTransport
    ? {
        target: "pino-pretty",
        options: { colorize: true }
      }
    : undefined
});
