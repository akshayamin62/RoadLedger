import type { TransactionDocument } from "../models/Transaction";
import type { VehicleDocument } from "../models/Vehicle";

export function resolveVehicleIds(input: {
  vehicleIds?: string[];
  vehicleId?: string;
}): string[] {
  if (input.vehicleIds?.length) {
    return [...new Set(input.vehicleIds)];
  }
  if (input.vehicleId) {
    return [input.vehicleId];
  }
  return [];
}

export function billLabel(billNumber?: string | null): string {
  const trimmed = (billNumber ?? "").trim();
  return trimmed || "—";
}

export function populatedVehicles(tx: TransactionDocument): VehicleDocument[] {
  const ids = tx.vehicleIds?.length
    ? tx.vehicleIds
    : tx.vehicleId
      ? [tx.vehicleId]
      : [];

  return ids
    .map((entry) => {
      if (entry && typeof entry === "object" && "registrationNumber" in entry) {
        return entry as unknown as VehicleDocument;
      }
      return null;
    })
    .filter((v): v is VehicleDocument => Boolean(v));
}