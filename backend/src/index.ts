import app from "./app";
import { connectDatabase } from "./config/db";
import { env } from "./config/env";
import { migrateDriverMobileIndex } from "./scripts/migrateDriverMobileIndex";
import { migratePartyGstIndex } from "./scripts/migratePartyGstIndex";
import { migrateSparePartPayments } from "./scripts/migrateSparePayments";
import { migrateTransactionBillIndex } from "./scripts/migrateTransactionBillIndex";
import { migrateTransactionVehicles } from "./scripts/migrateTransactionVehicles";

async function start() {
  await connectDatabase();
  await migratePartyGstIndex();
  await migrateDriverMobileIndex();
  await migrateSparePartPayments();
  await migrateTransactionVehicles();
  await migrateTransactionBillIndex();
  app.listen(env.port, () => {
    console.log(`RoadLedger API listening on port ${env.port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
