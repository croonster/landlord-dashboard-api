import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3000),
  MONGODB_URI: z.string().min(1),
  /** "iam" uses the Lambda role to sign in to Atlas, so no database password exists. */
  MONGODB_AUTH: z.enum(["uri", "iam"]).default("uri"),
  COGNITO_USER_POOL_ID: z.string().min(1),
  COGNITO_CLIENT_IDS: z.string().min(1).transform((s) => s.split(",")),
  CORS_ORIGINS: z.string().default("").transform((s) => s.split(",").filter(Boolean)),
});

export type Config = z.infer<typeof envSchema>;

export const loadConfig = (env: NodeJS.ProcessEnv = process.env): Config => envSchema.parse(env);
