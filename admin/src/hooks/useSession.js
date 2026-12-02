import { ENDPOINTS, fetchJson } from "../lib/api.js";

export function useSession({
  password,
  setPassword,
  setSession,
  setStatus,
  toast,
  loadCatalogue,
  resetAdminState,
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
      await loadCatalogue();
      setSession(true);
      toast("Admin session opened.");
    } catch (error) {
      setStatus(error.message || "Sign-in failed");
      toast(error.message, 5000);
    }
  }

  async function logout() {
    try {
      await fetchJson(ENDPOINTS.logout, { method: "POST" });
    } catch (error) {
      setStatus("Sign-out failed");
      toast(error.message || "Sign-out failed", 5000);
      return;
    }
    resetAdminState();
    setSession(false);
    setStatus("Signed out");
  }

  return { login, logout };
}
