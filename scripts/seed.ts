/**
 * Fills a local database with a sample landlord, two properties and a year of
 * transactions, owned by the local dev user. Safe to re-run: it clears that user's data first.
 */
import mongoose from "mongoose";
import { taxYearBounds, taxYearFor } from "@croonster/landlord-core";
import { LOCAL_DEV_USER } from "../src/middleware/auth.js";
import { Landlord } from "../src/models/Landlord.js";
import { Property } from "../src/models/Property.js";
import { Transaction } from "../src/models/Transaction.js";
import { User } from "../src/models/User.js";

export const seed = async () => {
  const taxYear = taxYearFor(new Date());
  const { start } = taxYearBounds(taxYear);
  const startYear = Number(start.slice(0, 4));

  const existing = await User.findOne({ cognitoSub: LOCAL_DEV_USER.userId });
  if (existing) {
    const props = await Property.find({ "owners.landlordId": { $in: existing.landlordIds } }, { _id: 1 });
    const propertyIds = props.map((p) => p._id);
    await Transaction.deleteMany().where("propertyId").in(propertyIds);
    await Property.deleteMany().where("_id").in(propertyIds);
    await Landlord.deleteMany().where("_id").in(existing.landlordIds);
    await existing.deleteOne();
  }

  const landlord = await Landlord.create({
    name: "Sample Landlord",
    nation: "england",
    otherIncome: [{ taxYear, nonPropertyPence: 4_200_000 }], // £42,000 salary
  });
  const user = await User.create({ cognitoSub: LOCAL_DEV_USER.userId, email: LOCAL_DEV_USER.email, landlordIds: [landlord._id] });
  await Landlord.updateOne({ _id: landlord._id }, { userIds: [user._id] });

  const owners = [{ landlordId: landlord._id, sharePct: 100 }];
  const flat = await Property.create({
    nickname: "Riverside flat",
    address: { line1: "12 River Court", town: "Leeds", postcode: "LS1 4AB" },
    nation: "england",
    type: "residential",
    owners,
  });
  const house = await Property.create({
    nickname: "Elm Street house",
    address: { line1: "48 Elm Street", town: "Sheffield", postcode: "S10 2HQ" },
    nation: "england",
    type: "furnished",
    owners,
  });

  const rows = [];
  for (let m = 0; m < 12; m++) {
    const month = ((3 + m) % 12) + 1; // April onwards
    const year = month >= 4 ? startYear : startYear + 1;
    const date = `${year}-${String(month).padStart(2, "0")}-15`;
    if (new Date(date) > new Date()) break;
    rows.push(
      { propertyId: flat._id, kind: "income", category: "rentIncome", amountPence: 95_000, date, description: "Rent" },
      { propertyId: house._id, kind: "income", category: "rentIncome", amountPence: 135_000, date, description: "Rent" },
      { propertyId: flat._id, kind: "expense", category: "residentialFinancialCost", amountPence: 32_000, date, description: "Mortgage interest" },
      { propertyId: house._id, kind: "expense", category: "residentialFinancialCost", amountPence: 41_000, date, description: "Mortgage interest" },
      { propertyId: house._id, kind: "expense", category: "professionalFees", amountPence: 13_500, date, description: "Letting agent" },
    );
  }
  rows.push(
    { propertyId: flat._id, kind: "expense", category: "premisesRunningCosts", amountPence: 28_000, date: `${startYear}-05-02`, description: "Landlord insurance" },
    { propertyId: house._id, kind: "expense", category: "repairsAndMaintenance", amountPence: 46_000, date: `${startYear}-08-20`, description: "Boiler repair" },
  );

  await Transaction.insertMany(
    rows
      .filter((r) => new Date(r.date) <= new Date())
      .map((r) => ({ ...r, landlordIds: [landlord._id], taxYear: taxYearFor(r.date), status: "paid", source: "manual" })),
  );
  return { taxYear, transactions: rows.length };
};

// Run directly: pnpm seed
if (process.argv[1]?.endsWith("seed.ts")) {
  const uri = process.env.MONGODB_URI ?? "mongodb://localhost:27017/landlord";
  await mongoose.connect(uri);
  const result = await seed();
  console.log(`Seeded sample data for tax year ${result.taxYear} into ${uri}`);
  await mongoose.disconnect();
}
