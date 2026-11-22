import mongoose from "mongoose";

export async function migrateTransactionBillIndex(): Promise<void> {
  const collection = mongoose.connection.collection("transactions");
  const indexes = await collection.indexes();
  const legacy = indexes.find(
    (index) =>
      index.key?.userId === 1 &&
      index.key?.billNumber === 1 &&
      index.unique === true &&
      !index.partialFilterExpression,
  );

  if (legacy?.name) {
    await collection.dropIndex(legacy.name);
    console.log("Dropped legacy unique bill number index on transactions");
  }
}