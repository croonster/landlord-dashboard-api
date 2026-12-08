import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const app = createApp({
  corsOrigins: ["http://localhost:5173"],
  verifyToken: async (token) => {
    if (token !== "good-token") throw new Error("bad token");
    return { userId: "user-1", email: "test@example.com" };
  },
});

describe("API", () => {
  it("reports health without signing in", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("sets security headers", async () => {
    const res = await request(app).get("/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("rejects requests with no token", async () => {
    const res = await request(app).get("/properties");
    expect(res.status).toBe(401);
  });

  it("rejects requests with a bad token", async () => {
    const res = await request(app).get("/properties").set("Authorization", "Bearer forged");
    expect(res.status).toBe(401);
  });

  it("validates transaction bodies before touching the database", async () => {
    const res = await request(app)
      .post("/transactions")
      .set("Authorization", "Bearer good-token")
      .send({ kind: "expense", category: "holidays", amountPence: -5 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Invalid request");
  });

  it("rejects an unsupported tax year format", async () => {
    const res = await request(app)
      .get("/tax/estimate?taxYear=2026&landlordId=abc")
      .set("Authorization", "Bearer good-token");
    expect(res.status).toBe(400);
  });
});
