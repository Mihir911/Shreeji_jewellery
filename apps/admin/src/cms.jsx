import React from "react";
import CMS from "decap-cms-app";
import cloudinary from "decap-cms-media-library-cloudinary";
import {
  productSchema,
  taxonomySchema,
  homepageSchema,
} from "@aurelia/catalog-contract";
import config from "../config.json";
import { validateEntry } from "./validate-entry.js";
import { fromJS } from "immutable";
CMS.registerMediaLibrary(cloudinary);
// No local/Git media source. Every image field uses the external media library.
CMS.registerEventListener({
  name: "preSave",
  handler: ({ entry }) =>
    fromJS(
      validateEntry(
        entry.get("collection"),
        entry.get("slug"),
        entry.get("data").toJS(),
        config.media_library.config.cloud_name,
      ),
    ),
});
CMS.registerPreviewTemplate("products", ({ entry }) => {
  const p = entry.get("data").toJS();
  return (
    <article
      style={{
        padding: 32,
        background: "#f7f1e8",
        color: "#18130e",
        fontFamily: "Georgia",
      }}
    >
      <small>PRIVATE PREVIEW — NOT LIVE</small>
      <h1>{p.name}</h1>
      <p>{p.description}</p>
      {(p.images || []).map((i, n) => (
        <figure key={n}>
          <img src={i.url} alt={i.alt} style={{ maxWidth: 500 }} />
          <figcaption>{i.alt}</figcaption>
        </figure>
      ))}
      <p>Product code: {p.sku}</p>
      <p>
        {p.published
          ? "Eligible for publication after successful deployment."
          : "Unpublished draft."}
      </p>
    </article>
  );
});
CMS.init({ config, load_config_file: false });
function hideAdminLoader() {
  const loader = document.getElementById("aurelia-admin-loader");
  if (!loader || loader.classList.contains("hide")) return;
  loader.classList.add("hide");
  loader.addEventListener("transitionend", () => loader.remove(), {
    once: true,
  });
  setTimeout(() => loader.remove(), 900);
}
if (document.getElementById("nc-root")?.childElementCount) {
  requestAnimationFrame(hideAdminLoader);
} else {
  let ticks = 0;
  const poll = setInterval(() => {
    if (document.getElementById("nc-root")?.childElementCount || ++ticks > 30) {
      clearInterval(poll);
      requestAnimationFrame(hideAdminLoader);
    }
  }, 100);
}
