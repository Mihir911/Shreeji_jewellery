import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./style.css";

const emptyCatalog = {
  products: [],
  categories: [],
  collections: [],
  homepage: { banners: [], editorial: { title: "", description: "", image: null }, reviews: [] },
};

async function boot() {
  let catalog = emptyCatalog;
  let config = {};
  try {
    const [catalogResponse, configResponse] = await Promise.all([
      fetch("/api/catalogue", { headers: { Accept: "application/json" } }),
      fetch("/api/public-config", { headers: { Accept: "application/json" } }),
    ]);
    if (catalogResponse.ok) catalog = await catalogResponse.json();
    if (configResponse.ok) config = await configResponse.json();
  } catch {
    config = {};
  }
  const props = {
    catalog,
    path: location.pathname,
    site: config.siteUrl || window.location.origin,
    number: config.whatsapp || "",
  };
  createRoot(document.getElementById("root")).render(<App {...props} />);
}

boot();
