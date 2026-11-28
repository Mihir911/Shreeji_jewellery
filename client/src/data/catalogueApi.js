export function problemMessage(payload, fallback) {
  return payload?.detail || payload?.error || payload?.title || fallback;
}

export async function readResponse(response, fallback) {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) return { error: problemMessage(payload, fallback) };
  return { data: payload };
}

export async function loadStorefrontData(emptyCatalog) {
  let catalog = emptyCatalog;
  let config = {};
  let apiError = "";
  try {
    const [catalogResponse, configResponse] = await Promise.all([
      fetch("/api/catalogue", { headers: { Accept: "application/json" } }),
      fetch("/api/public-config", { headers: { Accept: "application/json" } }),
    ]);
    const [catalogResult, configResult] = await Promise.all([
      readResponse(catalogResponse, "Catalogue service is unavailable."),
      readResponse(configResponse, "Site configuration is unavailable."),
    ]);
    if (catalogResult.data) catalog = catalogResult.data;
    if (configResult.data) config = configResult.data;
    apiError = catalogResult.error || configResult.error || "";
  } catch {
    apiError = "Storefront service is unavailable.";
  }
  return { catalog, config, apiError };
}
