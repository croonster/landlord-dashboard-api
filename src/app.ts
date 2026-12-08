import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { requireAuth, type TokenVerifier } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { healthRouter } from "./routes/health.js";
import { meRouter } from "./routes/me.js";
import { propertiesRouter } from "./routes/properties.js";
import { taxRouter } from "./routes/tax.js";
import { transactionsRouter } from "./routes/transactions.js";

export interface AppOptions {
  verifyToken: TokenVerifier;
  corsOrigins: string[];
}

export const createApp = ({ verifyToken, corsOrigins }: AppOptions) => {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1); // behind API Gateway

  app.use(helmet());
  app.use(cors({ origin: corsOrigins, credentials: false }));
  app.use(express.json({ limit: "100kb" }));
  // API Gateway throttles too; this is a second line per client IP.
  app.use(rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: "draft-8", legacyHeaders: false }));

  app.use(healthRouter);

  app.use(requireAuth(verifyToken));
  app.use(meRouter);
  app.use(propertiesRouter);
  app.use(transactionsRouter);
  app.use(taxRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
};
