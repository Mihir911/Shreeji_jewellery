export function sanitizeNext(value) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\r\n]/.test(value)
  )
    return "/admin/";
  if (
    value === "/login" ||
    value.startsWith("/login?") ||
    value === "/admin/login" ||
    value.startsWith("/admin/login?")
  )
    return "/admin/";
  if (!value.startsWith("/admin")) return "/admin/";
  return value;
}
