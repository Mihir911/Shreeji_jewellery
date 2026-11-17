// Generate Decap configuration from field definitions. Run after editing placeholders.
import fs from "node:fs/promises";
const f = (name, widget = "string", extra = {}) => ({
  name,
  label: name,
  widget,
  ...extra,
});
const flag = (name) => f(name, "boolean", { default: false });
const image = [
  f("url", "image", {
    media_library: { name: "cloudinary", allow_multiple: false },
    allow_multiple: false,
    choose_url: false,
  }),
  f("alt"),
];
const list = (name, fields) =>
  f(name, "list", { fields, default: [], required: false });
const relation = (name, file, multiple = false) =>
  f(name, "relation", {
    collection: "settings",
    file,
    search_fields: ["entries.*.name"],
    value_field: "entries.*.id",
    display_fields: ["entries.*.name"],
    multiple,
    required: !multiple,
  });
const optional = (name) =>
  f(name, "string", { required: false, default: null });
const taxonomy = [
  f("id"),
  f("name"),
  f("slug"),
  f("description", "text", { default: "", required: false }),
  f("image", "object", { required: false, default: null, fields: image }),
  flag("published"),
];
if (process.env.CMS_REQUIRED === "1") {
  for (const key of [
    "CMS_ADMIN_ORIGIN",
    "CMS_SITE_URL",
    "CMS_REPO",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
  ])
    if (!process.env[key]) throw Error("Missing " + key);
}
const origin = (value, fallback) => {
  const url = new URL(value || fallback);
  if (url.protocol !== "https:" || url.pathname !== "/")
    throw Error("CMS URLs must be HTTPS origins");
  return url.origin;
};
const adminOrigin = origin(
  process.env.CMS_ADMIN_ORIGIN,
  "https://admin.example.com",
);
const siteOrigin = origin(process.env.CMS_SITE_URL, "https://www.example.com");
const fields = [
  f("id"),
  f("name"),
  f("slug"),
  f("sku"),
  f("description", "text"),
  relation("category", "categories"),
  relation("collections", "collections", true),
  list("images", image),
  ...["material", "plating", "purity"].map(optional),
  f("gemstones", "list", { default: [], required: false }),
  list("variants", [f("id"), f("label")]),
  f("price", "number", {
    value_type: "float",
    min: 0,
    required: false,
    default: null,
  }),
  f("oldPrice", "number", {
    value_type: "float",
    min: 0,
    required: false,
    default: null,
  }),
  f("stock", "number", {
    value_type: "int",
    min: 0,
    required: false,
    default: null,
  }),
  optional("badge"),
  ...["published", "featured", "trending", "newArrival"].map(flag),
  f("createdAt", "datetime", {
    format: "YYYY-MM-DD",
    date_format: "YYYY-MM-DD",
    time_format: false,
  }),
  f("seo", "object", { fields: [optional("title"), optional("description")] }),
];
const config = {
  backend: {
    name: "github",
    repo: process.env.CMS_REPO || "OWNER/PRIVATE_REPOSITORY",
    branch: process.env.CMS_BRANCH || "main",
    base_url: adminOrigin,
    auth_endpoint: "auth",
    site_domain: new URL(adminOrigin).hostname,
  },
  site_url: siteOrigin,
  media_folder: "DISABLED-GIT-MEDIA",
  media_library: {
    name: "cloudinary",
    config: {
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME || "REPLACE_CLOUD",
      api_key: process.env.CLOUDINARY_API_KEY || "REPLACE_PUBLIC_API_KEY",
    },
    use_secure_url: true,
  },
  collections: [
    {
      name: "products",
      label: "Products",
      folder: "apps/storefront/src/catalog/products",
      create: true,
      delete: true,
      format: "json",
      extension: "json",
      identifier_field: "id",
      slug: "{{id}}",
      summary: "{{name}} — {{sku}} — Published: {{published}}",
      view_filters: [
        { label: "Drafts", field: "published", pattern: false },
        { label: "Published", field: "published", pattern: true },
      ],
      fields,
    },
    {
      name: "settings",
      label: "Catalogue settings",
      files: [
        ...["categories", "collections"].map((name) => ({
          name,
          label: name,
          file: "apps/storefront/src/catalog/" + name + ".json",
          fields: [list("entries", taxonomy)],
        })),
        {
          name: "homepage",
          label: "Homepage",
          file: "apps/storefront/src/catalog/homepage.json",
          fields: [
            list("banners", [
              f("id"),
              f("title"),
              f("eyebrow"),
              f("subtitle", "text"),
              f("image", "object", { fields: image }),
              f("cta"),
              f("path"),
              flag("published"),
            ]),
            f("editorial", "object", {
              fields: [
                f("title"),
                f("description", "text"),
                f("image", "object", {
                  required: false,
                  default: null,
                  fields: image,
                }),
              ],
            }),
            list("reviews", [
              f("id"),
              f("name"),
              f("city"),
              f("text", "text"),
              f("rating", "number", {
                value_type: "int",
                min: 1,
                max: 5,
                required: true,
              }),
            ]),
          ],
        },
      ],
    },
  ],
};
await fs.mkdir("apps/admin/public", { recursive: true });
await fs.writeFile("apps/admin/config.json", JSON.stringify(config, null, 2));
// JSON is a YAML 1.2 subset. Both representations are deliberately identical.
await fs.writeFile("apps/admin/config.yml", JSON.stringify(config, null, 2));
await fs.writeFile(
  "apps/admin/public/config.yml",
  JSON.stringify(config, null, 2),
);
