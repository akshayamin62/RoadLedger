import type { Request, Response } from "express";
import mongoose from "mongoose";
import { Driver } from "../models/Driver";
import { DriverTransaction } from "../models/DriverTransaction";
import type { PaymentMode } from "../models/Transaction";
import { Vehicle } from "../models/Vehicle";
import { logActivity } from "../services/activity.service";
import { paginated, success } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { endOfDay, startOfDay } from "../utils/dates";
import { BadRequestError, NotFoundError } from "../utils/httpError";
import { rupeesToPaise } from "../utils/money";
import { escapeRegex, parsePagination } from "../utils/pagination";
import { serializeDriverTransaction } from "../utils/serialize";

function populatePaths() {
  return [
    { path: "driverId", select: "name mobileNumber createdAt updatedAt" },
    { path: "vehicleId", select: "vehicleType registrationNumber createdAt updatedAt" },
  ];
}

async function assertOwnedDriver(userId: string, driverId: string) {
  const driver = await Driver.findOne({ _id: driverId, userId });
  if (!driver) throw new BadRequestError("Selected driver is invalid");
  return driver;
}

async function assertOwnedVehicle(userId: string, vehicleId: string) {
  const vehicle = await Vehicle.findOne({ _id: vehicleId, userId });
  if (!vehicle) throw new BadRequestError("Selected vehicle is invalid");
  return vehicle;
}

export const createDriverTransaction = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.auth!.userId;
  const body = req.body as {
    driverId: string;
    vehicleId: string;
    fromDate: Date;
    toDate: Date;
    amountGiven: number;
    amountGivenDate: Date;
    paymentMode: PaymentMode;
    remark?: string;
  };

  const driver = await assertOwnedDriver(userId, body.driverId);
  await assertOwnedVehicle(userId, body.vehicleId);

  const record = await DriverTransaction.create({
    userId,
    driverId: body.driverId,
    vehicleId: body.vehicleId,
    fromDate: body.fromDate,
    toDate: body.toDate,
    amountGivenPaise: rupeesToPaise(body.amountGiven),
    amountGivenDate: body.amountGivenDate,
    paymentMode: body.paymentMode,
    remark: (body.remark ?? "").trim(),
  });
  await record.populate(populatePaths());
  await logActivity({
    userId,
    action: "CREATED",
    module: "DRIVER_TRANSACTION",
    description: `Recorded ₹${body.amountGiven.toFixed(2)} for driver ${driver.name}`,
    relatedRecordId: record.id,
    performedBy: req.auth!.email,
  });
  return success(res, serializeDriverTransaction(record), 201, "Driver transaction added");
});

export const listDriverTransactions = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.auth!.userId;
  const query = req.query as Record<string, string | undefined>;
  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, unknown> = { userId };

  if (query.driverId) filter.driverId = query.driverId;
  if (query.vehicleId) filter.vehicleId = query.vehicleId;
  if (query.fromDate || query.toDate) {
    filter.$and = [
      ...(query.fromDate ? [{ toDate: { $gte: startOfDay(new Date(query.fromDate)) } }] : []),
      ...(query.toDate ? [{ fromDate: { $lte: endOfDay(new Date(query.toDate)) } }] : []),
    ];
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), "i");
    const [drivers, vehicles] = await Promise.all([
      Driver.find({ userId, $or: [{ name: regex }, { mobileNumber: regex }] }).select("_id"),
      Vehicle.find({ userId, registrationNumber: regex }).select("_id"),
    ]);
    filter.$or = [
      { remark: regex },
      { driverId: { $in: drivers.map((d) => d._id) } },
      { vehicleId: { $in: vehicles.map((v) => v._id) } },
    ];
  }

  const sortMap: Record<string, Record<string, 1 | -1>> = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    amount_high: { amountGivenPaise: -1 },
    amount_low: { amountGivenPaise: 1 },
  };
  const sort = sortMap[query.sort ?? "newest"] ?? { createdAt: -1 };

  const [items, total] = await Promise.all([
    DriverTransaction.find(filter).populate(populatePaths()).sort(sort).skip(skip).limit(limit),
    DriverTransaction.countDocuments(filter),
  ]);
  return paginated(res, items.map(serializeDriverTransaction), { page, limit, total });
});

export const getDriverTransaction = asyncHandler(async (req: Request, res: Response) => {
  const record = await DriverTransaction.findOne({
    _id: req.params.id,
    userId: req.auth!.userId,
  }).populate(populatePaths());
  if (!record) throw new NotFoundError("Driver transaction not found");
  return success(res, serializeDriverTransaction(record));
});

export const updateDriverTransaction = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.auth!.userId;
  const record = await DriverTransaction.findOne({ _id: req.params.id, userId });
  if (!record) throw new NotFoundError("Driver transaction not found");

  const body = req.body as {
    driverId: string;
    vehicleId: string;
    fromDate: Date;
    toDate: Date;
    amountGiven: number;
    amountGivenDate: Date;
    paymentMode: PaymentMode;
    remark?: string;
  };

  const driver = await assertOwnedDriver(userId, body.driverId);
  await assertOwnedVehicle(userId, body.vehicleId);
  if (body.toDate < body.fromDate) throw new BadRequestError("To Date cannot be earlier than From Date");

  record.driverId = new mongoose.Types.ObjectId(body.driverId);
  record.vehicleId = new mongoose.Types.ObjectId(body.vehicleId);
  record.fromDate = body.fromDate;
  record.toDate = body.toDate;
  record.amountGivenPaise = rupeesToPaise(body.amountGiven);
  record.amountGivenDate = body.amountGivenDate;
  record.paymentMode = body.paymentMode;
  record.remark = (body.remark ?? "").trim();
  await record.save();
  await record.populate(populatePaths());

  await logActivity({
    userId,
    action: "UPDATED",
    module: "DRIVER_TRANSACTION",
    description: `Updated driver payment for ${driver.name}`,
    relatedRecordId: record.id,
    performedBy: req.auth!.email,
  });
  return success(res, serializeDriverTransaction(record), 200, "Driver transaction updated");
});

export const deleteDriverTransaction = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.auth!.userId;
  const record = await DriverTransaction.findOne({ _id: req.params.id, userId }).populate({
    path: "driverId",
    select: "name",
  });
  if (!record) throw new NotFoundError("Driver transaction not found");
  const driverName =
    record.driverId && typeof record.driverId === "object" && "name" in record.driverId
      ? String((record.driverId as { name: string }).name)
      : "driver";
  await record.deleteOne();
  await logActivity({
    userId,
    action: "DELETED",
    module: "DRIVER_TRANSACTION",
    description: `Deleted driver payment for ${driverName}`,
    relatedRecordId: record.id,
    performedBy: req.auth!.email,
  });
  return success(res, null, 200, "Driver transaction deleted");
});