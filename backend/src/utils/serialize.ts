import type { ActivityLogDocument } from "../models/ActivityLog";
import type { DriverDocument } from "../models/Driver";
import type { DriverTransactionDocument } from "../models/DriverTransaction";
import type { PartyDocument } from "../models/Party";
import type { SparePartDocument } from "../models/SparePart";
import type { TransactionDocument } from "../models/Transaction";
import type { UserDocument } from "../models/User";
import type { VehicleDocument } from "../models/Vehicle";
import { paiseToRupees } from "./money";
import { populatedVehicles } from "./transactionVehicles";

export function serializeUser(user: UserDocument) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function serializeVehicle(vehicle: VehicleDocument) {
  return {
    id: vehicle.id,
    vehicleType: vehicle.vehicleType,
    registrationNumber: vehicle.registrationNumber,
    createdAt: vehicle.createdAt,
    updatedAt: vehicle.updatedAt,
  };
}

export function serializeParty(party: PartyDocument) {
  return {
    id: party.id,
    name: party.name,
    gstNumber: party.gstNumber || "",
    company: party.company,
    createdAt: party.createdAt,
    updatedAt: party.updatedAt,
  };
}

function isVehicle(value: unknown): value is VehicleDocument {
  return Boolean(value && typeof value === "object" && "registrationNumber" in value);
}

function isParty(value: unknown): value is PartyDocument {
  return Boolean(value && typeof value === "object" && "gstNumber" in value);
}

function isDriver(value: unknown): value is DriverDocument {
  return Boolean(value && typeof value === "object" && "mobileNumber" in value);
}

export function serializeDriver(driver: DriverDocument) {
  return {
    id: driver.id,
    name: driver.name,
    mobileNumber: driver.mobileNumber,
    createdAt: driver.createdAt,
    updatedAt: driver.updatedAt,
  };
}

export function serializeDriverTransaction(record: DriverTransactionDocument) {
  const driver = isDriver(record.driverId) ? record.driverId : null;
  const vehicle = isVehicle(record.vehicleId) ? record.vehicleId : null;

  return {
    id: record.id,
    driverId: driver ? driver.id : record.driverId.toString(),
    vehicleId: vehicle ? vehicle.id : record.vehicleId.toString(),
    driver: driver ? serializeDriver(driver) : undefined,
    vehicle: vehicle ? serializeVehicle(vehicle) : undefined,
    fromDate: record.fromDate,
    toDate: record.toDate,
    amountGiven: paiseToRupees(record.amountGivenPaise),
    amountGivenPaise: record.amountGivenPaise,
    amountGivenDate: record.amountGivenDate,
    paymentMode: record.paymentMode,
    remark: record.remark ?? "",
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function serializeTransaction(tx: TransactionDocument) {
  const vehicles = populatedVehicles(tx);
  const vehicle = vehicles[0] ?? (isVehicle(tx.vehicleId) ? tx.vehicleId : null);
  const party = isParty(tx.partyId) ? tx.partyId : null;
  const vehicleIds = tx.vehicleIds?.length
    ? tx.vehicleIds.map((id) => (typeof id === "object" && id && "_id" in id ? String((id as { _id: unknown })._id) : String(id)))
    : vehicle
      ? [vehicle.id]
      : [tx.vehicleId.toString()];

  return {
    id: tx.id,
    serialNumber: tx.serialNumber,
    vehicleId: vehicle ? vehicle.id : tx.vehicleId.toString(),
    vehicleIds,
    partyId: party ? party.id : tx.partyId.toString(),
    vehicle: vehicle ? serializeVehicle(vehicle) : undefined,
    vehicles: vehicles.length ? vehicles.map(serializeVehicle) : vehicle ? [serializeVehicle(vehicle)] : [],
    party: party ? serializeParty(party) : undefined,
    fromDate: tx.fromDate,
    toDate: tx.toDate,
    billNumber: tx.billNumber ?? "",
    place: tx.place ?? "",
    billAmount: paiseToRupees(tx.billAmountPaise),
    billAmountPaise: tx.billAmountPaise,
    payments: tx.payments.map((payment) => ({
      id: (payment as { _id?: { toString(): string } })._id?.toString(),
      amount: paiseToRupees(payment.amountPaise),
      amountPaise: payment.amountPaise,
      receivedDate: payment.receivedDate,
      paymentMode: payment.paymentMode,
      createdAt: payment.createdAt,
    })),
    totalReceivedAmount: paiseToRupees(tx.totalReceivedPaise),
    pendingAmount: paiseToRupees(tx.pendingAmountPaise),
    paymentStatus: tx.paymentStatus,
    createdAt: tx.createdAt,
    updatedAt: tx.updatedAt,
  };
}

export function serializeSparePart(part: SparePartDocument) {
  const payments = part.payments ?? [];
  const totalPaidPaise = payments.reduce((sum, payment) => sum + payment.amountPaise, 0);
  const pendingAmountPaise = Math.max(0, part.amountPaise - totalPaidPaise);
  const paymentStatus =
    totalPaidPaise === 0 ? "PENDING" : pendingAmountPaise === 0 ? "PAID" : "PARTIALLY_PAID";

  return {
    id: part.id,
    partName: part.partName ?? "",
    company: part.company,
    vehicleId: isVehicle(part.vehicleId) ? part.vehicleId.id : part.vehicleId ? part.vehicleId.toString() : undefined,
    vehicle: isVehicle(part.vehicleId) ? serializeVehicle(part.vehicleId) : undefined,
    remark: part.remark ?? "",
    providerName: part.providerName,
    purchaseDate: part.purchaseDate,
    amount: paiseToRupees(part.amountPaise),
    amountPaise: part.amountPaise,
    payments: payments.map((payment) => ({
      id: (payment as { _id?: { toString(): string } })._id?.toString(),
      amount: paiseToRupees(payment.amountPaise),
      amountPaise: payment.amountPaise,
      receivedDate: payment.receivedDate,
      paymentMode: payment.paymentMode,
      createdAt: payment.createdAt,
    })),
    totalPaidAmount: paiseToRupees(totalPaidPaise),
    pendingAmount: paiseToRupees(pendingAmountPaise),
    paymentStatus: part.paymentStatus ?? paymentStatus,
    createdAt: part.createdAt,
    updatedAt: part.updatedAt,
  };
}

export function serializeActivity(log: ActivityLogDocument) {
  return {
    id: log.id,
    serialNumber: log.serialNumber,
    action: log.action,
    module: log.module,
    description: log.description,
    relatedRecordId: log.relatedRecordId ?? null,
    dateTime: log.createdAt,
    performedBy: log.performedBy,
  };
}
