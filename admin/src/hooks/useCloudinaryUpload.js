import { uploadToCloudinary } from "../lib/image.js";

export function useCloudinaryUpload({ config, setStatus }) {
  async function uploadImage(file, maxWidth, maxHeight, quality) {
    if (!file) return null;
    if (!config.cloudName || !config.uploadPreset) {
      setStatus("Cloudinary is not configured");
      throw Error("Cloudinary upload is not configured.");
    }
    setStatus("Uploading image to Cloudinary…");
    try {
      const result = await uploadToCloudinary(
        file,
        maxWidth,
        maxHeight,
        quality,
        config,
      );
      setStatus("Catalogue ready · MongoDB");
      return result;
    } catch (error) {
      setStatus("Image upload failed");
      throw error;
    }
  }

  return uploadImage;
}
