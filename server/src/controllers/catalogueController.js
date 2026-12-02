import { sendProblem } from "../http/problem.js";
import {
  countCatalogue,
  loadPublicCatalogue,
  persistCatalogue,
  readAdminCatalogue,
  validateCatalogue,
} from "../services/catalogueService.js";
import { getRuntime } from "../runtime.js";

function logFailure(req, res, error) {
  const { logger } = getRuntime(req);
  if (typeof logger.error !== "function") return;
  logger.error(
    JSON.stringify({
      level: "error",
      requestId: res.locals?.requestId,
      method: req.method,
      path: req.path,
      status: 503,
      error: error?.name || "Error",
      message: String(error?.message || "").slice(0, 300),
    }),
  );
}

// @route   GET /api/catalogue
// @desc    Get the published storefront catalogue
// @access  Public
export const publicCatalogue = async (req, res) => {
  const runtime = getRuntime(req);
  try {
    res.json(await loadPublicCatalogue(runtime));
  } catch (error) {
    logFailure(req, res, error);
    sendProblem(
      res,
      503,
      "CATALOGUE_UNAVAILABLE",
      "Catalogue service is unavailable.",
      req,
    );
  }
};

// @route   GET /api/admin/catalogue
// @desc    Get the full catalogue for admin editing
// @access  Private (requires login and admin access)
export const adminCatalogue = async (req, res) => {
  const runtime = getRuntime(req);
  try {
    res.json(await readAdminCatalogue(runtime));
  } catch (error) {
    logFailure(req, res, error);
    sendProblem(
      res,
      503,
      "CATALOGUE_UNAVAILABLE",
      "Catalogue service is unavailable.",
      req,
    );
  }
};

// @route   POST /api/admin/validate
// @desc    Validate a catalogue without saving it
// @access  Private (requires login and admin access)
export const validate = async (req, res) => {
  const runtime = getRuntime(req);
  try {
    const catalog = validateCatalogue(runtime, req.body);
    res.json({ ok: true, counts: countCatalogue(catalog) });
  } catch (error) {
    sendProblem(
      res,
      422,
      "VALIDATION_FAILED",
      error.message || "Catalogue validation failed.",
      req,
    );
  }
};

// @route   POST /api/admin/catalogue
// @desc    Validate and replace the catalogue at the expected revision
// @access  Private (requires login and admin access)
export const replace = async (req, res) => {
  const runtime = getRuntime(req);
  let catalog;
  try {
    catalog = validateCatalogue(runtime, req.body);
  } catch (error) {
    return sendProblem(
      res,
      422,
      "VALIDATION_FAILED",
      error.message || "Catalogue validation failed.",
      req,
    );
  }
  const revision = req.body?.revision;
  if (!Number.isInteger(revision) || revision < 0)
    return sendProblem(
      res,
      428,
      "REVISION_REQUIRED",
      "Reload the catalogue before saving.",
      req,
    );
  try {
    const saved = await persistCatalogue(runtime, catalog, revision);
    res.json({ ok: true, ...saved });
  } catch (error) {
    if (error?.code === "CATALOGUE_CONFLICT")
      return sendProblem(
        res,
        409,
        "CATALOGUE_CONFLICT",
        "The catalogue changed in another session. Reload before saving.",
        req,
      );
    if (error?.code === "CATALOGUE_TRANSACTION_UNAVAILABLE")
      return sendProblem(
        res,
        503,
        "CATALOGUE_TRANSACTION_UNAVAILABLE",
        error.message,
        req,
      );
    logFailure(req, res, error);
    sendProblem(
      res,
      503,
      "CATALOGUE_UNAVAILABLE",
      "Catalogue service is unavailable.",
      req,
    );
  }
};
