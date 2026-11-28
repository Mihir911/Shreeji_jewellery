import { uploadToCloudinary } from "../lib/image.js";

export function useCloudinaryUpload({ config, setStatus }) {
  async function uploadImage(file, maxWidth, maxHeight, quality) {
    if (!file) return null;
    if (!config.cloudName || !config.uploadPreset)
      throw Error("Cloudinary upload is not configured.");
    setStatus("Uploading image to Cloudinary…");
    const result = await uploadToCloudinary(file, maxWidth, maxHeight, quality, config);
    setStatus("Catalogue ready · MongoDB");
    return result;
  }

  return uploadImage;
}
