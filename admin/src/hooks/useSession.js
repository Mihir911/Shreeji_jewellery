import { emptyCatalog } from "../app/constants.js";
import { ENDPOINTS, fetchJson } from "../lib/api.js";

export function useSession({
  password,
  setPassword,
  setSession,
  setCatalog,
  setStatus,
  toast,
  loadCatalogue,
}) {
  async function login(event) {
    event.preventDefault();
    try {
      setStatus("Signing in…");
      await fetchJson(ENDPOINTS.login, {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      setPassword("");
      setSession(true);
      await loadCatalogue();
      toast("Admin session opened.");
    } catch (error) {
      setStatus(error.message || "Sign-in failed");
      toast(error.message, 5000);
    }
  }

  async function logout() {
    try {
      await fetchJson(ENDPOINTS.logout, { method: "POST" });
    } catch {}
    setSession(false);
    setCatalog(emptyCatalog);
    setStatus("Signed out");
  }

  return { login, logout };
}
