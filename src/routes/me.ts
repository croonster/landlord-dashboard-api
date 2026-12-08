import { Router } from "express";
import { Landlord } from "../models/Landlord.js";
import { User } from "../models/User.js";

export const meRouter = Router().get("/me", async (req, res) => {
  const auth = req.auth!;
  // First sign-in creates the user record; Cognito already verified the email.
  const user =
    (await User.findOne({ cognitoSub: auth.userId })) ??
    (await User.create({ cognitoSub: auth.userId, email: auth.email ?? "unknown", landlordIds: [] }));
  const landlords = await Landlord.find({ _id: { $in: user.landlordIds } }, { name: 1 }).lean();
  res.json({ id: user.id, email: user.email, landlords: landlords.map((l) => ({ id: String(l._id), name: l.name })) });
});
