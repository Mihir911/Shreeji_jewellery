import { useRef } from "react";
import { ENDPOINTS, fetchJson } from "../lib/api.js";

export function useCatalogue({
  catalog,
  setCatalog,
  setConfig,
  setProductForm,
  setStatus,
  setSaving,
  toast,
  onUnauthorized,
}) {
  const savingRef = useRef(false);

  async function loadCatalogue() {
    try {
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
      return nextCatalog;
    } catch (error) {
      if (error.status === 401) onUnauthorized?.();
      throw error;
    }
  }

  async function saveCatalogue(candidate, message) {
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    setStatus("Saving catalogue…");
    try {
      const payload = {
        ...candidate,
        revision: candidate.revision ?? catalog.revision ?? 0,
      };
      const result = await fetchJson(ENDPOINTS.catalogue, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setCatalog({ ...candidate, revision: result.revision });
      setStatus("Catalogue ready · MongoDB");
      toast(message);
      return true;
    } catch (error) {
      if (error.status === 401) onUnauthorized?.();
      else {
        setStatus("Save failed");
        toast(error.message, 6000);
      }
      return false;
    } finally {
      savingRef.current = false;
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
