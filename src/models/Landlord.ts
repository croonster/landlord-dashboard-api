import { Schema, model } from "mongoose";

const landlordSchema = new Schema(
  {
    name: { type: String, required: true },
    nation: { type: String, enum: ["england", "wales", "northern-ireland", "scotland"], required: true },
    userIds: [{ type: Schema.Types.ObjectId, ref: "User", index: true }],
    /** Other income per tax year, in pence, used by the tax estimate. */
    otherIncome: [{ taxYear: String, nonPropertyPence: { type: Number, default: 0 } }],
    mtd: {
      enrolled: { type: Boolean, default: false },
      /** Encrypted with a KMS key before storage; never returned to clients. */
      ninoEncrypted: { type: String, select: false },
    },
  },
  { timestamps: true, strict: "throw" },
);

export const Landlord = model("Landlord", landlordSchema);
