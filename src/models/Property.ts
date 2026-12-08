import { Schema, model } from "mongoose";

const propertySchema = new Schema(
  {
    nickname: { type: String, required: true },
    address: { line1: String, line2: String, town: String, postcode: String },
    nation: { type: String, enum: ["england", "wales", "northern-ireland", "scotland"], required: true },
    type: { type: String, enum: ["residential", "furnished", "hmo", "commercial"], required: true },
    owners: [
      {
        _id: false,
        landlordId: { type: Schema.Types.ObjectId, ref: "Landlord", required: true },
        sharePct: { type: Number, required: true },
      },
    ],
    purchasedOn: String,
    archivedAt: Date,
  },
  { timestamps: true, strict: "throw" },
);
propertySchema.index({ "owners.landlordId": 1 });

export const Property = model("Property", propertySchema);
