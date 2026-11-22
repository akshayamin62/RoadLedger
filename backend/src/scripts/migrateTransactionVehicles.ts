import { Transaction } from "../models/Transaction";

export async function migrateTransactionVehicles(): Promise<void> {
  const txs = await Transaction.find({
    $or: [{ vehicleIds: { $exists: false } }, { vehicleIds: { $size: 0 } }],
  });

  for (const tx of txs) {
    if (tx.vehicleId) {
      tx.vehicleIds = [tx.vehicleId];
      await tx.save();
    }
  }

  if (txs.length) {
    console.log(`Migrated ${txs.length} transaction(s) to vehicleIds`);
  }
}