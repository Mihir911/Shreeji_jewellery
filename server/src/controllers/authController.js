import { sendProblem } from "../http/problem.js";
import {
  loginAdmin,
  logoutAdmin,
  readAdminSession,
} from "../services/authService.js";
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

function setCookie(res, config, token) {
  res.cookie(config.cookieName, token, {
    httpOnly: true,
    secure: config.secure,
    sameSite: "lax",
    path: "/",
    maxAge: config.sessionHours * 3600000,
  });
}

function clearCookie(res, config) {
  res.clearCookie(config.cookieName, {
    httpOnly: true,
    secure: config.secure,
    sameSite: "lax",
    path: "/",
  });
}

// @route   POST /api/login
// @desc    Log in with the admin password and create a session
// @access  Public
export const login = async (req, res) => {
  const runtime = getRuntime(req);
  const password = req.body?.password;
  if (typeof password !== "string" || !password || password.length > 128)
    return sendProblem(
      res,
      400,
      "INVALID_PASSWORD",
      "Enter a valid password.",
      req,
    );
  const result = await loginAdmin(runtime, password);
  if (!result.ok && result.status >= 500)
    logFailure(req, res, Error(result.error));
  if (!result.ok)
    return sendProblem(
      res,
      result.status,
      result.status === 401
        ? "INVALID_CREDENTIALS"
        : result.status === 400
          ? "INVALID_PASSWORD"
          : "SESSION_STORE_UNAVAILABLE",
      result.error,
      req,
    );
  setCookie(res, runtime.config, result.token);
  res.json({ ok: true });
};

// @route   POST /api/logout
// @desc    End the current admin session
// @access  Private (requires login)
export const logout = async (req, res) => {
  const runtime = getRuntime(req);
  try {
    await logoutAdmin(runtime, req);
  } catch (error) {
    logFailure(req, res, error);
    return sendProblem(
      res,
      503,
      "SESSION_STORE_UNAVAILABLE",
      "Session storage is unavailable.",
      req,
    );
  }
  clearCookie(res, runtime.config);
  res.json({ ok: true });
};

// @route   GET /api/session
// @desc    Check whether the current request has an active admin session
// @access  Public
export const session = async (req, res) => {
  const runtime = getRuntime(req);
  try {
    res.json({ authenticated: Boolean(await readAdminSession(runtime, req)) });
  } catch (error) {
    logFailure(req, res, error);
    sendProblem(
      res,
      503,
      "SESSION_STORE_UNAVAILABLE",
      "Session storage is unavailable.",
      req,
    );
  }
};
