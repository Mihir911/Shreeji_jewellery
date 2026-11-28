import { sendProblem } from "../http/problem.js";

export function createAuthController(auth, config) {
  function setCookie(res, token) {
    res.cookie(config.cookieName, token, {
      httpOnly: true,
      secure: config.secure,
      sameSite: "lax",
      path: "/",
      maxAge: config.sessionHours * 3600000,
    });
  }

  function clearCookie(res) {
    res.clearCookie(config.cookieName, {
      httpOnly: true,
      secure: config.secure,
      sameSite: "lax",
      path: "/",
    });
  }

  async function login(req, res) {
    const password = req.body?.password;
    if (typeof password !== "string" || !password || password.length > 128)
      return sendProblem(
        res,
        400,
        "INVALID_PASSWORD",
        "Enter a valid password.",
        req,
      );
    const result = await auth.login(password);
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
    setCookie(res, result.token);
    res.json({ ok: true });
  }

  async function endSession(req, res) {
    await auth.logout(req);
    clearCookie(res);
  }

  async function logout(req, res) {
    await endSession(req, res);
    res.json({ ok: true });
  }

  async function session(req, res) {
    try {
      res.json({ authenticated: Boolean(await auth.readSession(req)) });
    } catch {
      sendProblem(
        res,
        503,
        "SESSION_STORE_UNAVAILABLE",
        "Session storage is unavailable.",
        req,
      );
    }
  }

  return { login, logout, session, endSession, clearCookie };
}
