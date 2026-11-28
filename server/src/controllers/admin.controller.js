import fs from "node:fs";
import path from "node:path";
import { sendProblem } from "../http/problem.js";

export function createAdminController(authController, adminDir) {
  async function logoutPage(req, res) {
    await authController.endSession(req, res);
    res.redirect("/admin/login");
  }

  function spa(req, res) {
    const index = path.join(adminDir, "index.html");
    if (!fs.existsSync(index))
      return sendProblem(
        res,
        503,
        "ADMIN_BUILD_MISSING",
        "Admin build is missing.",
        req,
      );
    res.set("Cache-Control", "no-store");
    res.sendFile(index);
  }

  return { logoutPage, spa };
}
