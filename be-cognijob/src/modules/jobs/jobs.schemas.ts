import { z } from "zod";

const jobStatusSchema = z.enum(["draft", "published", "closed"]);
const optionalDateSchema = z.union([z.coerce.date(), z.null()]).optional();

const normalizedSkillsSchema = z
  .union([z.string(), z.array(z.string()), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (Array.isArray(val)) {
      const cleaned = val.map((s) => s.trim()).filter(Boolean);
      return cleaned.length > 0 ? cleaned.join(", ") : null;
    }
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  });

const jobMutationFieldsSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().min(1).optional(),
  requirements: z.string().trim().min(1).optional(),
  employmentType: z.string().trim().min(1).max(100).optional(),
  location: z.string().trim().min(1).max(150).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  salaryRange: z.string().trim().max(100).nullable().optional(),
  status: jobStatusSchema.optional(),
  expiresAt: optionalDateSchema,
  benefits: z.string().trim().nullable().optional(),
  level: z.string().trim().max(50).nullable().optional(),
  skills: normalizedSkillsSchema
});

export const jobParamsSchema = z.object({
  id: z.uuid()
});

export const jobQuerySchema = z.object({
  search: z.string().optional(),
  status: jobStatusSchema.optional()
});

export const createJobSchema = jobMutationFieldsSchema
  .extend({
    status: jobStatusSchema.default("draft")
  })
  .refine(
    (value: Record<string, unknown>) => Object.keys(value).some((key) => key !== "status"),
    "At least one field must be provided"
  );

export const updateJobSchema = jobMutationFieldsSchema.refine(
  (value: Record<string, unknown>) => Object.keys(value).length > 0,
  "At least one field must be provided"
);
