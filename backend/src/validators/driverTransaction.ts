import { z } from "zod";
import { PAYMENT_MODES } from "../models/Transaction";
import { objectIdSchema, rupeeAmountSchema } from "./common";

export const remarkSchema = z
  .union([z.string(), z.undefined(), z.null()])
  .transform((value) => (value ?? "").toString().trim())
  .refine((value) => value.length <= 500, "Remark must be at most 500 characters");

export const driverTransactionBodySchema = z
  .object({
    driverId: objectIdSchema,
    vehicleId: objectIdSchema,
    fromDate: z.coerce.date(),
    toDate: z.coerce.date(),
    amountGiven: rupeeAmountSchema,
    amountGivenDate: z.coerce.date(),
    paymentMode: z.enum(PAYMENT_MODES),
    remark: remarkSchema.optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.toDate < data.fromDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["toDate"],
        message: "To Date cannot be earlier than From Date",
      });
    }
  });

export const driverTransactionQuerySchema = z.object({
  search: z.string().optional(),
  driverId: objectIdSchema.optional(),
  vehicleId: objectIdSchema.optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  sort: z.enum(["newest", "oldest", "amount_high", "amount_low"]).optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
});

export const driverTransactionIdParamsSchema = z.object({
  id: objectIdSchema,
});