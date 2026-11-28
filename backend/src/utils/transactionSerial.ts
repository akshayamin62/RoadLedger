import mongoose from "mongoose";
import { Counter, nextSequence } from "../models/Counter";
import { Transaction } from "../models/Transaction";
import { ConflictError, BadRequestError } from "./httpError";

export function parseTransactionSerial(requested: number): number {
  const serial = Math.trunc(requested);
  if (!Number.isFinite(serial) || serial < 1) {
    throw new BadRequestError("Serial number must be a positive integer");
  }
  return serial;
}

export async function assertTransactionSerialAvailable(
  userId: string,
  serial: number,
  excludeTransactionId?: string,
): Promise<void> {
  const duplicate = await Transaction.findOne({
    userId,
    serialNumber: serial,
    ...(excludeTransactionId
      ? { _id: { $ne: new mongoose.Types.ObjectId(excludeTransactionId) } }
      : {}),
  });
  if (duplicate) throw new ConflictError("Serial number already exists");
}

export async function syncTransactionCounter(userId: string, serial: number): Promise<void> {
  const key = `transaction:${userId}`;
  const counter = await Counter.findOne({ key });
  const current = counter?.seq ?? 0;
  if (serial > current) {
    await Counter.findOneAndUpdate({ key }, { $set: { seq: serial } }, { upsert: true });
  }
}

export async function allocateTransactionSerial(
  userId: string,
  requested?: number,
): Promise<number> {
  const key = `transaction:${userId}`;
  if (requested !== undefined && requested !== null) {
    const serial = parseTransactionSerial(requested);
    await assertTransactionSerialAvailable(userId, serial);
    await syncTransactionCounter(userId, serial);
    return serial;
  }
  return nextSequence(key);
}