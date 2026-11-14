import React from "react";
import { hydrateRoot, createRoot } from "react-dom/client";
import App from "./App.jsx";
import catalog from "./.generated/catalog.json";
import "./style.css";
const props = {
  catalog,
  path: location.pathname,
  site: import.meta.env.VITE_SITE_URL,
  number: import.meta.env.VITE_WHATSAPP_NUMBER,
};
const root = document.getElementById("root");
if (root.hasChildNodes()) hydrateRoot(root, <App {...props} />);
else createRoot(root).render(<App {...props} />);
