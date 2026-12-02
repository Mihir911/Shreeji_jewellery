import { useState } from "react";
import { slugify } from "../lib/format.js";
import { uniqueId } from "../lib/ids.js";

export function useTaxonomy({ catalog, mutateCatalogue, toast }) {
  const [forms, setForms] = useState({ categories: "", collections: "" });

  function setForm(kind, value) {
    setForms((current) => ({ ...current, [kind]: value }));
  }

  function usedByProducts(kind, item) {
    return catalog.products.some((product) =>
      kind === "categories"
        ? product.category === item.id
        : (product.collections || []).includes(item.id),
    );
  }

  function usedByBanner(item) {
    return (catalog.homepage?.banners || []).some(
      (banner) =>
        banner.published &&
        (banner.path.includes(`/${item.slug}/`) ||
          banner.path.includes(`/${item.id}/`)),
    );
  }

  async function add(kind, event) {
    event.preventDefault();
    const name = forms[kind].trim();
    if (!name) return toast("Enter a name.");
    if (name.length > 160) return toast("Keep names under 160 characters.");
    const base = slugify(name) || "item";
    if (
      catalog[kind].some(
        (item) =>
          item.slug === base ||
          item.name.toLowerCase() === name.toLowerCase(),
      )
    )
      return toast("That name already exists.");
    const used = new Set(catalog[kind].map((item) => item.id));
    const id = uniqueId(base, used);
    const item = {
      id,
      name,
      slug: id,
      description: "",
      image: null,
      published: true,
    };
    const saved = await mutateCatalogue(
      (candidate) => candidate[kind].push(item),
      `Added ${kind === "categories" ? "category" : "collection"}: ${name}`,
    );
    if (saved) setForm(kind, "");
  }

  async function rename(kind, id, value) {
    const name = value.trim();
    const item = catalog[kind].find((entry) => entry.id === id);
    if (!item || !name || name === item.name) return;
    if (name.length > 160) return toast("Keep names under 160 characters.");
    if (
      catalog[kind].some(
        (entry) =>
          entry.id !== id && entry.name.toLowerCase() === name.toLowerCase(),
      )
    )
      return toast("That name already exists.");
    await mutateCatalogue(
      (candidate) => {
        const target = candidate[kind].find((entry) => entry.id === id);
        if (target) target.name = name;
      },
      "Renamed to " + name,
    );
  }

  async function toggle(kind, id) {
    const item = catalog[kind].find((entry) => entry.id === id);
    if (!item) return;
    if (item.published && usedByProducts(kind, item))
      return toast("Reassign published products before hiding this.");
    await mutateCatalogue(
      (candidate) => {
        const target = candidate[kind].find((entry) => entry.id === id);
        if (target) target.published = !target.published;
      },
      `${item.published ? "Hidden" : "Published"} ${item.name}`,
    );
  }

  async function remove(kind, id) {
    const item = catalog[kind].find((entry) => entry.id === id);
    if (!item) return;
    if (usedByProducts(kind, item) || usedByBanner(item))
      return toast("Reassign products and banners before removing this.");
    if (!confirm("Remove this taxonomy item from MongoDB?")) return;
    await mutateCatalogue(
      (candidate) => {
        candidate[kind] = candidate[kind].filter((entry) => entry.id !== id);
      },
      "Removed " + item.name,
    );
  }

  return { forms, setForm, add, rename, toggle, remove };
}
