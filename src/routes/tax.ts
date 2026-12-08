import { Router } from "express";
import { estimateTax, getTaxRules, taxEstimateQuerySchema } from "@croonster/landlord-core";
import type { z } from "zod";
import { validateQuery } from "../middleware/validate.js";
import { HttpError } from "../middleware/errors.js";
import { Landlord } from "../models/Landlord.js";
import { Property } from "../models/Property.js";
import { Transaction } from "../models/Transaction.js";
import { assertLandlordAccess, landlordIdsFor } from "../scope.js";

export const taxRouter = Router().get("/tax/estimate", validateQuery(taxEstimateQuerySchema), async (req, res) => {
  const { taxYear, landlordId } = res.locals.query as z.infer<typeof taxEstimateQuerySchema>;
  const ids = await landlordIdsFor(req);
  assertLandlordAccess(ids, landlordId);

  const landlord = await Landlord.findById(landlordId).lean();
  if (!landlord) throw new HttpError(404, "Not found");
  const rules = getTaxRules(taxYear, landlord.nation);

  // This landlord's share of each property.
  const properties = await Property.find({ "owners.landlordId": landlordId }).lean();
  const share = new Map(
    properties.map((p) => [String(p._id), (p.owners.find((o) => o.landlordId.equals(landlordId))?.sharePct ?? 0) / 100]),
  );

  const rows = await Transaction.find({
    propertyId: { $in: properties.map((p) => p._id) },
    taxYear,
    status: "paid",
  }).lean();

  let propertyIncome = 0;
  let propertyExpenses = 0;
  let residentialFinanceCosts = 0;
  for (const t of rows) {
    const amount = Math.round(t.amountPence * (share.get(String(t.propertyId)) ?? 0));
    if (t.kind === "income") propertyIncome += amount;
    else if (t.category === "residentialFinancialCost") residentialFinanceCosts += amount;
    else if (t.category !== "rentARoomExpenses") propertyExpenses += amount;
  }

  const nonPropertyIncome = landlord.otherIncome?.find((o) => o.taxYear === taxYear)?.nonPropertyPence ?? 0;
  res.json(estimateTax({ nonPropertyIncome, propertyIncome, propertyExpenses, residentialFinanceCosts }, rules));
});
