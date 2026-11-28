import mongoose, { Schema, Types } from "mongoose";
import { PAYMENT_MODES, type PaymentMode } from "./Transaction";

export interface DriverTransactionDocument extends mongoose.Document {
  userId: Types.ObjectId;
  driverId: Types.ObjectId;
  vehicleId: Types.ObjectId;
  fromDate: Date;
  toDate: Date;
  amountGivenPaise: number;
  amountGivenDate: Date;
  paymentMode: PaymentMode;
  remark: string;
  createdAt: Date;
  updatedAt: Date;
}

const driverTransactionSchema = new Schema<DriverTransactionDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    driverId: { type: Schema.Types.ObjectId, ref: "Driver", required: true },
    vehicleId: { type: Schema.Types.ObjectId, ref: "Vehicle", required: true },
    fromDate: { type: Date, required: true },
    toDate: { type: Date, required: true },
    amountGivenPaise: { type: Number, required: true, min: 1 },
    amountGivenDate: { type: Date, required: true },
    paymentMode: { type: String, enum: PAYMENT_MODES, required: true },
    remark: { type: String, required: false, trim: true, default: "" },
  },
  { timestamps: true },
);

driverTransactionSchema.index({ userId: 1, driverId: 1 });
driverTransactionSchema.index({ userId: 1, vehicleId: 1 });
driverTransactionSchema.index({ userId: 1, fromDate: 1, toDate: 1 });
driverTransactionSchema.index({ userId: 1, amountGivenDate: 1 });

export const DriverTransaction = mongoose.model<DriverTransactionDocument>(
  "DriverTransaction",
  driverTransactionSchema,
);