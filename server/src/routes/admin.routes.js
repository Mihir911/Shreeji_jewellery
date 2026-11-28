import express from "express";
import { asyncRoute } from "../middleware/async.middleware.js";

export function createAdminRouter(adminController, adminDir, adminPublicDir, guard) {
  const router = express.Router();
  const noStore = (res) => res.set("Cache-Control", "no-store");

  router.use(
    express.static(adminPublicDir, {
      index: false,
      dotfiles: "deny",
      fallthrough: true,
    }),
  );
  router.get("/logout", asyncRoute(adminController.logoutPage));
  router.use(guard);
  router.use(
    express.static(adminDir, {
      index: false,
      dotfiles: "deny",
      fallthrough: true,
      setHeaders: noStore,
    }),
  );
  router.get(/^\/.*$/, adminController.spa);

  return router;
}
