import { errorMessage } from "./api.js";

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

export async function resizedImage(file, maxWidth, maxHeight, quality) {
  const image = await readImage(file);
  const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

export async function uploadToCloudinary(file, maxWidth, maxHeight, quality, config) {
  const previewData = await resizedImage(file, maxWidth, maxHeight, quality);
  const blob = await (await fetch(previewData)).blob();
  const body = new FormData();
  body.append("file", blob, file.name.replace(/\.[^.]+$/, "") + ".jpg");
  body.append("upload_preset", config.uploadPreset);
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`,
    { method: "POST", body },
  );
  const data = await response.json();
  if (!response.ok) throw Error(errorMessage(data, "Upload failed"));
  return { preview: previewData, url: data.secure_url };
}
