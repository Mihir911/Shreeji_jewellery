import React from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App.jsx";
import "./styles/index.css";
import emptyCatalog from "./data/emptyCatalog.js";
import { loadStorefrontData } from "./data/catalogueApi.js";

async function boot() {
  const { catalog, config, apiError } = await loadStorefrontData(emptyCatalog);
  const props = {
    catalog,
    path: location.pathname,
    site: config.siteUrl || window.location.origin,
    number: config.whatsapp || "",
    apiError,
  };
  createRoot(document.getElementById("root")).render(<App {...props} />);
}

boot();
