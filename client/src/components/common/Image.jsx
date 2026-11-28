import React from "react";

const PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#f9f1de"/><stop offset="1" stop-color="#d3b178"/></linearGradient></defs><rect width="100%" height="100%" fill="#efe4d2"/><circle cx="450" cy="450" r="250" fill="url(#g)" opacity=".18"/><path d="M250 360 L380 220 H520 L650 360 L450 650 Z" fill="url(#g)" stroke="#b4873f" stroke-width="16"/><path d="M380 220 L450 360 L520 220 M250 360 L450 650 L650 360 M250 360 H650" fill="none" stroke="#fff7e9" stroke-width="12" stroke-linecap="round" opacity=".95"/><text x="50%" y="775" text-anchor="middle" font-family="Georgia" font-size="56" fill="#7c6340">Shreeji Jewellers</text></svg>`,
  );
export function Image({ image, eager = false, className, imgRef }) {
  const responsive = (w) =>
    image.url.replace("/image/upload/", `/image/upload/f_auto,q_auto,w_${w}/`);
  return image ? (
    <img
      ref={imgRef}
      className={className}
      src={responsive(800)}
      srcSet={[400, 800, 1200]
        .map((w) => responsive(w) + " " + w + "w")
        .join(", ")}
      sizes="(max-width:650px) 90vw, (max-width:1050px) 45vw, 25vw"
      alt={image.alt}
      width="800"
      height="1000"
      loading={eager ? "eager" : "lazy"}
      onError={(e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.srcset = "";
        e.currentTarget.src = PLACEHOLDER_IMG;
      }}
    />
  ) : null;
}
