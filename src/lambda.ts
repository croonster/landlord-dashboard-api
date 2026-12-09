import serverless from "serverless-http";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { connectDb } from "./db.js";
import { verifierFor } from "./middleware/auth.js";

const config = loadConfig();
const verifyToken = await verifierFor(config);
const app = createApp({ verifyToken, corsOrigins: config.CORS_ORIGINS });
const wrapped = serverless(app);

export const handler: ReturnType<typeof serverless> = async (event, context) => {
  await connectDb(config);
  return wrapped(event, context);
};
