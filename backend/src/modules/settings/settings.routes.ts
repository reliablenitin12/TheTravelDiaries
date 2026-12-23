import { Router } from "express";
import { loadCmsSettings, publicSettingsFrom } from "../../lib/cms.js";
import { ok } from "../../utils/apiResponse.js";

export const settingsRouter = Router();

settingsRouter.get("/settings/public", async (_req, res, next) => {
  try {
    return ok(res, publicSettingsFrom(await loadCmsSettings()));
  } catch (error) {
    next(error);
  }
});
