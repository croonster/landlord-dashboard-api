/**
 * One command to run the API with no setup: starts an in-memory MongoDB,
 * seeds sample data, and serves the API with local sign-in.
 * Data is lost when you stop it. For data that persists, use Docker (see README).
 */
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { localVerifier } from "../src/middleware/auth.js";
import { seed } from "./seed.js";

const mongo = await MongoMemoryServer.create();
const uri = mongo.getUri("landlord");
await mongoose.connect(uri);
const { taxYear } = await seed();

const port = Number(process.env.PORT ?? 3000);
const corsOrigins = ["http://localhost:5173", "http://localhost:8081"];
createApp({ verifyToken: localVerifier, corsOrigins }).listen(port, () => {
  console.log(`API on http://localhost:${port} with sample data for ${taxYear}`);
  console.log(`Sign-in is local: send "Authorization: Bearer local-dev"`);
});

const stop = async () => {
  await mongoose.disconnect();
  await mongo.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
