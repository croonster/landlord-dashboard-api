import { Router } from "express";
import { z } from "zod";
import { taxYearFor, transactionInputSchema, type TransactionInput } from "@croonster/landlord-core";
import { validateBody, validateQuery } from "../middleware/validate.js";
import { HttpError } from "../middleware/errors.js";
import { Property } from "../models/Property.js";
import { Transaction } from "../models/Transaction.js";
import { landlordIdsFor } from "../scope.js";

const listQuery = z.object({
  taxYear: z.string().regex(/^\d{4}-\d{2}$/),
  propertyId: z.string().regex(/^[a-f0-9]{24}$/).optional(),
});

export const transactionsRouter = Router()
  .get("/transactions", validateQuery(listQuery), async (req, res) => {
    const { taxYear, propertyId } = res.locals.query as z.infer<typeof listQuery>;
    const ids = await landlordIdsFor(req);
    const rows = await Transaction.find({
      landlordIds: { $in: ids },
      taxYear,
      ...(propertyId ? { propertyId } : {}),
    })
      .sort({ date: -1 })
      .limit(1000)
      .lean();
    res.json(rows.map(({ _id, ...t }) => ({ id: String(_id), ...t })));
  })
  .post("/transactions", validateBody(transactionInputSchema), async (req, res) => {
    const input = req.body as TransactionInput;
    const ids = await landlordIdsFor(req);
    const property = await Property.findOne({ _id: input.propertyId, "owners.landlordId": { $in: ids } }).lean();
    if (!property) throw new HttpError(404, "Property not found");
    const created = await Transaction.create({
      ...input,
      landlordIds: property.owners.map((o) => o.landlordId),
      taxYear: taxYearFor(input.date),
    });
    res.status(201).json({ id: created.id, ...input, taxYear: created.taxYear });
  });
