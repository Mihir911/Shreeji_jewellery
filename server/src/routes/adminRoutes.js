import express from "express";
import { sendProblem } from "../http/problem.js";
import { spa } from "../controllers/adminController.js";
import { adminPageGuard } from "../middleware/sessionMiddleware.js";

export function createAdminRouter(adminDir, adminPublicDir) {
  const router = express.Router();
  const noStore = (res) => res.set("Cache-Control", "no-store");

  router.get("/index.html", (req, res) => res.redirect("/admin/"));
  router.use(
    express.static(adminPublicDir, {
      index: false,
      dotfiles: "deny",
      fallthrough: true,
    }),
  );
  router.use(
    express.static(adminDir, {
      index: false,
      dotfiles: "deny",
      fallthrough: true,
      setHeaders: noStore,
    }),
  );
  router.use(adminPageGuard);
  router.get("/logout", (req, res) =>
    sendProblem(res, 405, "METHOD_NOT_ALLOWED", "Use POST /api/logout.", req),
  );
  router.get(/^\/.*$/, spa);

  return router;
}
