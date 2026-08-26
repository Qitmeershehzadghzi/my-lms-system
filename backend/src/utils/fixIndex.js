const mongoose = require("mongoose");
const env = require("../config/env");

async function fix() {
  await mongoose.connect(env.mongoUri);
  console.log("Connected to Mongo");

  try {
    const feeChallanCol = mongoose.connection.collection("feechallans");
    const countUpdated = await feeChallanCol.updateMany(
      { "payment.idempotencyKey": "" },
      { $unset: { "payment.idempotencyKey": "" } }
    );
    console.log("Unset empty idempotencyKey on feechallans:", countUpdated.modifiedCount);

    const indexes = await feeChallanCol.indexes();
    console.log("FeeChallan indexes:", indexes.map((i) => i.name));
    for (const idx of indexes) {
      if (idx.name.includes("idempotencyKey")) {
        await feeChallanCol.dropIndex(idx.name);
        console.log("Dropped index from feechallans:", idx.name);
      }
    }
  } catch (err) {
    console.error("Error on feechallans:", err.message);
  }

  try {
    const feeCol = mongoose.connection.collection("feecollections");
    await feeCol.updateMany(
      { "provider.idempotencyKey": "" },
      { $unset: { "provider.idempotencyKey": "" } }
    );
    const indexes = await feeCol.indexes();
    for (const idx of indexes) {
      if (idx.name.includes("idempotencyKey")) {
        await feeCol.dropIndex(idx.name);
        console.log("Dropped index from feecollections:", idx.name);
      }
    }
  } catch (err) {
    console.error("Error on feecollections:", err.message);
  }

  await mongoose.disconnect();
  console.log("Cleanup completed successfully!");
}

fix().catch(console.error);
