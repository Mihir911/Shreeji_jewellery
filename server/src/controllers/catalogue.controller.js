import { sendProblem } from "../http/problem.js";

export function createCatalogueController(catalogue) {
  async function publicCatalogue(req, res) {
    try {
      res.json(await catalogue.loadPublic());
    } catch {
      sendProblem(
        res,
        503,
        "CATALOGUE_UNAVAILABLE",
        "Catalogue service is unavailable.",
        req,
      );
    }
  }

  async function adminCatalogue(req, res) {
    try {
      res.json(await catalogue.readAdmin());
    } catch {
      sendProblem(
        res,
        503,
        "CATALOGUE_UNAVAILABLE",
        "Catalogue service is unavailable.",
        req,
      );
    }
  }

  async function validate(req, res) {
    try {
      const catalog = catalogue.validate(req.body);
      res.json({ ok: true, counts: catalogue.counts(catalog) });
    } catch (error) {
      sendProblem(
        res,
        422,
        "VALIDATION_FAILED",
        error.message || "Catalogue validation failed.",
        req,
      );
    }
  }

  async function replace(req, res) {
    let catalog;
    try {
      catalog = catalogue.validate(req.body);
    } catch (error) {
      return sendProblem(
        res,
        422,
        "VALIDATION_FAILED",
        error.message || "Catalogue validation failed.",
        req,
      );
    }
    try {
      const counts = await catalogue.persist(catalog);
      res.json({ ok: true, counts });
    } catch {
      sendProblem(
        res,
        503,
        "CATALOGUE_UNAVAILABLE",
        "Catalogue service is unavailable.",
        req,
      );
    }
  }

  return { publicCatalogue, adminCatalogue, validate, replace };
}
