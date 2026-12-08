import type { Request } from "express";
import { Types } from "mongoose";
import { HttpError } from "./middleware/errors.js";
import { User } from "./models/User.js";

/**
 * Every data query goes through these helpers, so a route can't forget to
 * restrict results to the signed-in user's landlords.
 */
export const landlordIdsFor = async (req: Request): Promise<Types.ObjectId[]> => {
  if (!req.auth) throw new HttpError(401, "Sign in required");
  const user = await User.findOne({ cognitoSub: req.auth.userId }).lean();
  return (user?.landlordIds ?? []) as Types.ObjectId[];
};

export const assertLandlordAccess = (ids: Types.ObjectId[], landlordId: string) => {
  if (!ids.some((id) => id.equals(landlordId))) throw new HttpError(404, "Not found");
};
