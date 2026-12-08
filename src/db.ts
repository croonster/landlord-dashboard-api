import mongoose from "mongoose";
import type { Config } from "./config.js";

mongoose.set("strictQuery", true);
// Refuse query operators ($gt, $where...) smuggled in through user input.
mongoose.set("sanitizeFilter", true);

let connecting: Promise<typeof mongoose> | null = null;

/** Reuses one connection across warm Lambda invocations. */
export const connectDb = (config: Config) => {
  if (!connecting) {
    connecting = mongoose.connect(config.MONGODB_URI, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 5000,
      ...(config.MONGODB_AUTH === "iam" ? { authMechanism: "MONGODB-AWS", authSource: "$external" } : {}),
    });
  }
  return connecting;
};
