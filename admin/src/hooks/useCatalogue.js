import { ENDPOINTS, fetchJson } from "../lib/api.js";

export function useCatalogue({
  catalog,
  setCatalog,
  setConfig,
  setProductForm,
  setStatus,
  setSaving,
  toast,
}) {
  async function loadCatalogue() {
    const [nextCatalog, nextConfig] = await Promise.all([
      fetchJson(ENDPOINTS.catalogue),
      fetchJson(ENDPOINTS.config),
    ]);
    setCatalog(nextCatalog);
    setConfig(nextConfig);
    setProductForm((form) => ({
      ...form,
      cat: form.cat || nextCatalog.categories[0]?.id || "",
    }));
    setStatus("Catalogue ready · MongoDB");
  }

  async function saveCatalogue(candidate, message) {
    setSaving(true);
    setStatus("Validating catalogue…");
    try {
      await fetchJson(ENDPOINTS.validate, {
        method: "POST",
        body: JSON.stringify(candidate),
      });
      await fetchJson(ENDPOINTS.catalogue, {
        method: "POST",
        body: JSON.stringify(candidate),
      });
      setCatalog(candidate);
      setStatus("Catalogue ready · MongoDB");
      toast(message);
      return true;
    } catch (error) {
      setStatus("Save failed");
      toast(error.message, 6000);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function mutateCatalogue(mutator, message) {
    const candidate = structuredClone(catalog);
    mutator(candidate);
    return saveCatalogue(candidate, message);
  }

  function saveHomepage(mutator, message) {
    return mutateCatalogue((candidate) => mutator(candidate.homepage), message);
  }

  return { loadCatalogue, mutateCatalogue, saveHomepage };
}
