export const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m],
  );
export const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
export const today = () => new Date().toISOString().slice(0, 10);
export const stars = (n) => "★".repeat(Math.max(1, Math.min(5, Number(n) || 5)));
