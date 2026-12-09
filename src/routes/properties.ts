import { Router } from "express";
import { propertyInputSchema, type PropertyInput } from "@croonster/landlord-core";
import { validateBody } from "../middleware/validate.js";
import { HttpError } from "../middleware/errors.js";
import { Property } from "../models/Property.js";
import { landlordIdsFor } from "../scope.js";

export const propertiesRouter = Router()
  .get("/properties", async (req, res) => {
    const ids = await landlordIdsFor(req);
    const properties = await Property.find({ "owners.landlordId": { $in: ids }, archivedAt: null }).lean();
    res.json(properties.map(({ _id, ...p }) => ({ id: String(_id), ...p })));
  })
  .post("/properties", validateBody(propertyInputSchema), async (req, res) => {
    const input = req.body as PropertyInput;
    const ids = await landlordIdsFor(req);
    // The user must belong to at least one owning landlord.
    if (!input.owners.some((o) => ids.some((id) => id.equals(o.landlordId)))) {
      throw new HttpError(403, "You must be one of the owners");
    }
    const created = await Property.create(input);
    res.status(201).json({ id: created.id, ...input });
  })
  .get("/properties/:id", async (req, res) => {
    if (!/^[a-f0-9]{24}$/.test(req.params.id)) throw new HttpError(404, "Not found");
    const ids = await landlordIdsFor(req);
    const p = await Property.findOne({ _id: req.params.id, "owners.landlordId": { $in: ids } }).lean();
    if (!p) throw new HttpError(404, "Not found");
    const { _id, ...rest } = p;
    res.json({ id: String(_id), ...rest });
  });
