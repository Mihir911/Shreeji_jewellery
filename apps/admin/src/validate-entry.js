import {
  productSchema,
  taxonomySchema,
  homepageSchema,
  imageSchema,
} from "@aurelia/catalog-contract";
export function validateEntry(collection, slug, input, cloud) {
  const data = structuredClone(input);
  if (collection === "products") {
    for (const key of ["material", "plating", "purity", "price"])
      if (data[key] === "" || data[key] === undefined) data[key] = null;
    data.seo ||= { title: null, description: null };
    for (const key of ["title", "description"])
      if (!data.seo[key]) data.seo[key] = null;
    const parsed = productSchema.parse(data);
    if (slug && slug !== parsed.id)
      throw Error(
        "Product ID is immutable. Create a new product rather than changing its ID.",
      );
    for (const i of parsed.images)
      if (new URL(i.url).pathname.split("/")[1] !== cloud)
        throw Error("Select an image from the configured Cloudinary cloud.");
    return parsed;
  }
  if (collection === "settings") {
    if (slug === "homepage") return homepageSchema.parse(data);
    if (
      !Array.isArray(data.entries) ||
      Object.keys(data).some((k) => k !== "entries")
    )
      throw Error("Expected taxonomy entries");
    return {
      entries: data.entries.map((row) =>
        taxonomySchema.parse({
          ...row,
          description: row.description || "",
          image: row.image || null,
        }),
      ),
    };
  }
  throw Error("Unknown catalogue collection");
}
