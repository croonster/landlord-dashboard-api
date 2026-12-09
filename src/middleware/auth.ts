import type { RequestHandler } from "express";
import { HttpError } from "./errors.js";

export interface AuthContext {
  /** Cognito user id (the token's sub claim). */
  userId: string;
  email?: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

/** Verifies a bearer token and returns who it belongs to. Injected so tests can use a fake. */
export type TokenVerifier = (token: string) => Promise<AuthContext>;

export const requireAuth =
  (verify: TokenVerifier): RequestHandler =>
  async (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) return next(new HttpError(401, "Sign in required"));
    try {
      req.auth = await verify(header.slice(7));
      next();
    } catch {
      next(new HttpError(401, "Sign in required"));
    }
  };

/** Real verifier: checks signature, expiry, issuer and client id of a Cognito access token. */
export const cognitoVerifier = async (userPoolId: string, clientIds: string[]): Promise<TokenVerifier> => {
  const { CognitoJwtVerifier } = await import("aws-jwt-verify");
  const verifier = CognitoJwtVerifier.create({ userPoolId, tokenUse: "access", clientId: clientIds });
  return async (token) => {
    const payload = await verifier.verify(token);
    return { userId: payload.sub, email: typeof payload.username === "string" ? payload.username : undefined };
  };
};

/** Local development only: the token "local-dev" signs in as the seeded local user. */
export const LOCAL_DEV_TOKEN = "local-dev";
export const LOCAL_DEV_USER: AuthContext = { userId: "local-dev-user", email: "dev@localhost" };

export const localVerifier: TokenVerifier = async (token) => {
  if (token !== LOCAL_DEV_TOKEN) throw new Error("Unknown local token");
  return LOCAL_DEV_USER;
};

export const verifierFor = async (config: { AUTH_MODE: string; COGNITO_USER_POOL_ID: string; COGNITO_CLIENT_IDS: string[] }) =>
  config.AUTH_MODE === "local" ? localVerifier : cognitoVerifier(config.COGNITO_USER_POOL_ID, config.COGNITO_CLIENT_IDS);
