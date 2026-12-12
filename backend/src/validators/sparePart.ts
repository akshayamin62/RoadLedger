import { z } from "zod";
import { COMPANIES } from "../models/Party";
import { PAYMENT_MODES, PAYMENT_STATUSES } from "../models/Transaction";
import { objectIdSchema, optionalRupeeAmountSchema, rupeeAmountSchema } from "./common";
import { remarkSchema } from "./driverTransaction";

export const optionalPartNameSchema = z
  .union([z.string(), z.undefined(), z.null()])
  .transform((value) => (value ?? "").toString().trim())
  .refine((value) => value.length <= 120, "Part Name/Bill no. must be at most 120 characters");

export const sparePartBodySchema = z
  .object({
    partName: optionalPartNameSchema.optional().default(""),
    company: z.enum(COMPANIES).optional(),
    vehicleId: z.union([objectIdSchema, z.literal("")]).optional(),
    remark: remarkSchema.optional().default(""),
    providerName: z.string().trim().min(1).max(120),
    purchaseDate: z.coerce.date(),
    amount: rupeeAmountSchema,
    paymentReceivedDate: z.coerce.date().optional(),
    paymentReceivedAmount: optionalRupeeAmountSchema.optional().default(0),
    paymentMode: z.enum(PAYMENT_MODES).optional(),
  })
  .superRefine((data, ctx) => {
    const received = data.paymentReceivedAmount ?? 0;
    if (received > 0) {
      if (!data.paymentReceivedDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["paymentReceivedDate"],
          message: "Payment date is required when a payment is recorded",
        });
      }
      if (!data.paymentMode) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["paymentMode"],
          message: "Payment mode is required when a payment amount is greater than zero",
        });
      }
      if (received > data.amount) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["paymentReceivedAmount"],
          message: "Payment cannot exceed bill amount",
        });
      }
    }
  });

export const updateSparePartSchema = z.object({
  partName: optionalPartNameSchema.optional(),
  company: z.union([z.enum(COMPANIES), z.literal("")]).optional(),
  vehicleId: z.union([objectIdSchema, z.literal("")]).optional(),
  remark: remarkSchema.optional(),
  providerName: z.string().trim().min(1).max(120),
  purchaseDate: z.coerce.date(),
  amount: rupeeAmountSchema,
});

export const sparePartQuerySchema = z.object({
  search: z.string().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
  sort: z.enum(["date_desc", "date_asc", "amount_high", "amount_low"]).optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
});
