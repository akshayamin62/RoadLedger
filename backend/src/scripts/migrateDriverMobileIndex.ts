import mongoose from "mongoose";

export async function migrateDriverMobileIndex(): Promise<void> {
  const collection = mongoose.connection.collection("drivers");
  const indexes = await collection.indexes();
  const legacy = indexes.find(
    (index) =>
      index.key?.userId === 1 &&
      index.key?.mobileNumber === 1 &&
      index.unique === true &&
      !index.partialFilterExpression,
  );

  if (legacy?.name) {
    await collection.dropIndex(legacy.name);
    console.log("Dropped legacy unique mobile index on drivers");
  }
}