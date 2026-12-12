import type { Request, Response } from "express";
import { Driver } from "../models/Driver";
import { DriverTransaction } from "../models/DriverTransaction";
import { logActivity } from "../services/activity.service";
import { paginated, success } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { ConflictError, NotFoundError } from "../utils/httpError";
import { escapeRegex, parsePagination } from "../utils/pagination";
import { serializeDriver } from "../utils/serialize";

export const createDriver = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.auth!.userId;
  const { name, mobileNumber } = req.body as { name: string; mobileNumber?: string };
  const mobile = (mobileNumber ?? "").trim();
  if (mobile) {
    const duplicate = await Driver.findOne({ userId, mobileNumber: mobile });
    if (duplicate) throw new ConflictError("A driver with this mobile number already exists");
  }

  const driver = await Driver.create({ userId, name, mobileNumber: mobile });
  await logActivity({
    userId,
    action: "CREATED",
    module: "DRIVER",
    description: `Added driver ${name}`,
    relatedRecordId: driver.id,
    performedBy: req.auth!.email,
  });
  return success(res, serializeDriver(driver), 201, "Driver added");
});

export const listDrivers = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.auth!.userId;
  const { search } = req.query as { search?: string };
  const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
  const filter: Record<string, unknown> = { userId };
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { mobileNumber: regex }];
  }

  const [items, total] = await Promise.all([
    Driver.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Driver.countDocuments(filter),
  ]);
  return paginated(res, items.map(serializeDriver), { page, limit, total });
});

export const getDriver = asyncHandler(async (req: Request, res: Response) => {
  const driver = await Driver.findOne({ _id: req.params.id, userId: req.auth!.userId });
  if (!driver) throw new NotFoundError("Driver not found");
  return success(res, serializeDriver(driver));
});

export const updateDriver = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.auth!.userId;
  const driver = await Driver.findOne({ _id: req.params.id, userId });
  if (!driver) throw new NotFoundError("Driver not found");
  const { name, mobileNumber } = req.body as { name: string; mobileNumber?: string };
  const mobile = (mobileNumber ?? "").trim();
  if (mobile) {
    const duplicate = await Driver.findOne({
      userId,
      mobileNumber: mobile,
      _id: { $ne: driver._id },
    });
    if (duplicate) throw new ConflictError("A driver with this mobile number already exists");
  }

  driver.name = name;
  driver.mobileNumber = mobile;
  await driver.save();
  await logActivity({
    userId,
    action: "UPDATED",
    module: "DRIVER",
    description: `Updated driver ${name}`,
    relatedRecordId: driver.id,
    performedBy: req.auth!.email,
  });
  return success(res, serializeDriver(driver), 200, "Driver updated");
});

export const deleteDriver = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.auth!.userId;
  const driver = await Driver.findOne({ _id: req.params.id, userId });
  if (!driver) throw new NotFoundError("Driver not found");

  const inUse = await DriverTransaction.exists({ userId, driverId: driver._id });
  if (inUse) throw new ConflictError("Cannot delete a driver that has payment records");

  await driver.deleteOne();
  await logActivity({
    userId,
    action: "DELETED",
    module: "DRIVER",
    description: `Deleted driver ${driver.name}`,
    relatedRecordId: driver.id,
    performedBy: req.auth!.email,
  });
  return success(res, null, 200, "Driver deleted");
});