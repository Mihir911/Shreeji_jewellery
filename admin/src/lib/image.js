import { errorMessage } from "./api.js";

const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 8 * 1024 * 1024;

export function validateImage(file) {
  if (!file) throw Error("Choose an image file first.");
  if (!ACCEPTED_TYPES.has(file.type))
    throw Error("Use a JPEG, PNG or WebP image.");
  if (file.size > MAX_BYTES) throw Error("Keep images under 8 MB.");
}

export function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(Error("That file is not a readable image."));
      image.src = reader.result;
    };
    reader.onerror = () => reject(Error("That file could not be read."));
    reader.readAsDataURL(file);
  });
}

function resizedImageBlob(file, maxWidth, maxHeight, quality) {
  return readImage(file).then((image) => {
    const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw Error("This browser cannot resize images.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(Error("That image could not be prepared.")),
        "image/jpeg",
        quality,
      );
    });
  });
}

export async function uploadToCloudinary(file, maxWidth, maxHeight, quality, config) {
  validateImage(file);
  const blob = await resizedImageBlob(file, maxWidth, maxHeight, quality);
  const body = new FormData();
  body.append("file", blob, file.name.replace(/\.[^.]+$/, "") + ".jpg");
  body.append("upload_preset", config.uploadPreset);
  let response;
  let data;
  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`,
      { method: "POST", body },
    );
    data = await response.json().catch(() => ({}));
  } catch {
    throw Error("Cloudinary could not be reached. Check your connection.");
  }
  if (!response.ok) throw Error(errorMessage(data, "Cloudinary upload failed."));
  if (!/^https:\/\/res\.cloudinary\.com\//.test(data.secure_url || ""))
    throw Error("Cloudinary did not return a secure image URL.");
  return { url: data.secure_url };
}
