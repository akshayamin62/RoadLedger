import { z } from "zod";
import { objectIdSchema } from "./common";

export const optionalMobileNumberSchema = z
  .union([z.string(), z.undefined(), z.null()])
  .transform((value) => (value ?? "").toString().trim())
  .refine(
    (value) => value === "" || /^[6-9]\d{9}$/.test(value),
    "Enter a valid 10-digit mobile number",
  );

export const driverBodySchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  mobileNumber: optionalMobileNumberSchema.optional().default(""),
});

export const driverQuerySchema = z.object({
  search: z.string().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
});

export const driverIdParamsSchema = z.object({
  id: objectIdSchema,
});