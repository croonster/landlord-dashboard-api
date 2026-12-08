import { Schema, model, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    cognitoSub: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    landlordIds: [{ type: Schema.Types.ObjectId, ref: "Landlord" }],
  },
  { timestamps: true, strict: "throw" },
);

export type UserDoc = InferSchemaType<typeof userSchema>;
export const User = model("User", userSchema);
