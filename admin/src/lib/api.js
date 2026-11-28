export const ENDPOINTS = {
  session: "/api/session",
  login: "/api/login",
  logout: "/api/logout",
  catalogue: "/api/admin/catalogue",
  validate: "/api/admin/validate",
  config: "/api/admin/config",
};

export function errorMessage(payload, fallback) {
  return (
    payload?.detail ||
    (typeof payload?.error === "string" ? payload.error : "") ||
    payload?.error?.message ||
    payload?.title ||
    fallback
  );
}

export class ApiError extends Error {
  constructor(payload, status) {
    super(errorMessage(payload, "The request could not be completed."));
    this.name = "ApiError";
    this.code = payload.code || "UNKNOWN_ERROR";
    this.status = status;
  }
}

export async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data, response.status);
  return data;
}
