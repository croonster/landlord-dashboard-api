import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";
import { localVerifier } from "../src/middleware/auth.js";

describe("local auth mode", () => {
  it("is refused in production", () => {
    expect(() => loadConfig({ NODE_ENV: "production", MONGODB_URI: "mongodb://x", AUTH_MODE: "local" })).toThrow(/not allowed/);
  });

  it("needs Cognito settings when not local", () => {
    expect(() => loadConfig({ MONGODB_URI: "mongodb://x" })).toThrow(/COGNITO/);
  });

  it("accepts only the local dev token", async () => {
    await expect(localVerifier("local-dev")).resolves.toMatchObject({ userId: "local-dev-user" });
    await expect(localVerifier("anything-else")).rejects.toThrow();
  });
});
