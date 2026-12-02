import fs from "node:fs";
import path from "node:path";
import { sendProblem } from "../http/problem.js";
import { getRuntime } from "../runtime.js";

// @route   GET /admin/*
// @desc    Serve the authenticated admin dashboard shell
// @access  Private (requires login and admin access)
export const spa = (req, res) => {
  const { adminDir } = getRuntime(req);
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
};
