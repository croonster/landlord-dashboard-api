import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3000),
  MONGODB_URI: z.string().min(1),
  /** "iam" uses the Lambda role to sign in to Atlas, so no database password exists. */
  MONGODB_AUTH: z.enum(["uri", "iam"]).default("uri"),
  /** "local" accepts the fixed token "local-dev" so the apps run without AWS. Never in production. */
  AUTH_MODE: z.enum(["cognito", "local"]).default("cognito"),
  COGNITO_USER_POOL_ID: z.string().default(""),
  COGNITO_CLIENT_IDS: z.string().default("").transform((s) => s.split(",").filter(Boolean)),
  CORS_ORIGINS: z.string().default("").transform((s) => s.split(",").filter(Boolean)),
});

export type Config = z.infer<typeof envSchema>;

export const loadConfig = (env: NodeJS.ProcessEnv = process.env): Config => {
  const config = envSchema.parse(env);
  if (config.AUTH_MODE === "local" && config.NODE_ENV === "production") {
    throw new Error("AUTH_MODE=local is not allowed in production");
  }
  if (config.AUTH_MODE === "cognito" && (!config.COGNITO_USER_POOL_ID || config.COGNITO_CLIENT_IDS.length === 0)) {
    throw new Error("COGNITO_USER_POOL_ID and COGNITO_CLIENT_IDS are required when AUTH_MODE=cognito");
  }
  return config;
};
