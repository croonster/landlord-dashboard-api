import { Schema, model } from "mongoose";

const transactionSchema = new Schema(
  {
    landlordIds: [{ type: Schema.Types.ObjectId, ref: "Landlord", required: true }],
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true },
    kind: { type: String, enum: ["income", "expense"], required: true },
    category: { type: String, required: true },
    amountPence: { type: Number, required: true, min: 1 },
    date: { type: String, required: true },
    taxYear: { type: String, required: true },
    status: { type: String, enum: ["expected", "paid"], default: "paid" },
    description: String,
    source: { type: String, enum: ["manual", "bank", "import"], default: "manual" },
    lockedBySubmissionId: { type: Schema.Types.ObjectId, ref: "Submission" },
  },
  { timestamps: true, strict: "throw" },
);
transactionSchema.index({ landlordIds: 1, taxYear: 1, date: -1 });
transactionSchema.index({ propertyId: 1, date: -1 });

export const Transaction = model("Transaction", transactionSchema);
