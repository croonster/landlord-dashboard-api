import type { RequestHandler } from "express";
import type { ZodType } from "zod";

/** Validates and replaces req.body with the parsed value; unknown fields are dropped. */
export const validateBody =
  <T>(schema: ZodType<T>): RequestHandler =>
  (req, _res, next) => {
    req.body = schema.parse(req.body);
    next();
  };

/** Validates the query string; the parsed value is available as res.locals.query. */
export const validateQuery =
  <T>(schema: ZodType<T>): RequestHandler =>
  (req, res, next) => {
    res.locals.query = schema.parse(req.query);
    next();
  };
