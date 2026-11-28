import { z } from "zod";
import { COMPANIES } from "../models/Party";
import { PAYMENT_MODES, PAYMENT_STATUSES } from "../models/Transaction";
import { objectIdSchema, rupeeAmountSchema } from "./common";

export const optionalBillNumberSchema = z
  .union([z.string(), z.undefined(), z.null()])
  .transform((value) => (value ?? "").toString().trim())
  .refine((value) => value.length <= 40, "Bill number must be at most 40 characters");

export const optionalPlaceSchema = z
  .union([z.string(), z.undefined(), z.null()])
  .transform((value) => (value ?? "").toString().trim())
  .refine((value) => value.length <= 120, "Place must be at most 120 characters");

export const paymentInputSchema = z.object({
  amount: rupeeAmountSchema,
  receivedDate: z.coerce.date(),
  paymentMode: z.enum(PAYMENT_MODES),
});

export const createTransactionSchema = z
  .object({
    vehicleIds: z.array(objectIdSchema).min(1).optional(),
    vehicleId: objectIdSchema.optional(),
    serialNumber: z.coerce.number().int().min(1).optional(),
    partyId: objectIdSchema,
    fromDate: z.coerce.date(),
    toDate: z.coerce.date(),
    billNumber: optionalBillNumberSchema.optional().default(""),
    place: optionalPlaceSchema.optional().default(""),
    billAmount: rupeeAmountSchema,
  })
  .superRefine((data, ctx) => {
    const hasVehicles =
      (data.vehicleIds?.length ?? 0) > 0 || Boolean(data.vehicleId);
    if (!hasVehicles) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["vehicleIds"],
        message: "Select at least one vehicle",
      });
    }
    if (data.toDate < data.fromDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["toDate"],
        message: "To Date cannot be earlier than From Date",
      });
    }
  });

export const updateTransactionSchema = z
  .object({
    serialNumber: z.coerce.number().int().min(1).optional(),
    vehicleIds: z.array(objectIdSchema).min(1).optional(),
    vehicleId: objectIdSchema.optional(),
    partyId: objectIdSchema.optional(),
    fromDate: z.coerce.date().optional(),
    toDate: z.coerce.date().optional(),
    billNumber: optionalBillNumberSchema.optional(),
    place: optionalPlaceSchema.optional(),
    billAmount: rupeeAmountSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.fromDate && data.toDate && data.toDate < data.fromDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["toDate"],
        message: "To Date cannot be earlier than From Date",
      });
    }
  });

export const transactionQuerySchema = z.object({
  search: z.string().optional(),
  vehicleId: objectIdSchema.optional(),
  partyId: objectIdSchema.optional(),
  company: z.enum(COMPANIES).optional(),
  paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  sort: z.enum(["newest", "oldest", "bill_high", "bill_low"]).optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
});

export const analyticsQuerySchema = z.object({
  fromDate: z.string().min(1),
  toDate: z.string().min(1),
});

export const paymentParamsSchema = z.object({
  id: objectIdSchema,
  paymentId: objectIdSchema,
});