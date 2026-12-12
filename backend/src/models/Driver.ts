import mongoose, { Schema, Types } from "mongoose";

export interface DriverDocument extends mongoose.Document {
  userId: Types.ObjectId;
  name: string;
  mobileNumber: string;
  createdAt: Date;
  updatedAt: Date;
}

const driverSchema = new Schema<DriverDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    mobileNumber: { type: String, required: false, trim: true, default: "" },
  },
  { timestamps: true },
);

driverSchema.index(
  { userId: 1, mobileNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { mobileNumber: { $type: "string", $gt: "" } },
  },
);
driverSchema.index({ userId: 1, name: 1 });

export const Driver = mongoose.model<DriverDocument>("Driver", driverSchema);