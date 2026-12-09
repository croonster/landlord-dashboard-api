import mongoose from "mongoose";
import type { Config } from "./config.js";

// Unknown fields in filters are dropped. Query-operator injection ($gt, $where...) is prevented
// because every user value reaches a query only after Zod has validated it as a plain string or number.
// (Mongoose's global sanitizeFilter is not used: it would also neutralise our own $in filters.)
mongoose.set("strictQuery", true);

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
