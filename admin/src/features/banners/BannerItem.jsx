import { esc } from "../../lib/format.js";

export default function BannerItem({ banner, onToggle, onRemove }) {
  return (
    <div className="listitem">
      <b>{esc(banner.title)}</b>
      <small>{esc(banner.eyebrow)} · {esc(banner.path)} · {banner.published ? "Published" : "Hidden"}</small>
      <br />
      <button className="small" onClick={() => onToggle(banner.id)}>{banner.published ? "Hide" : "Publish"}</button>
      <button className="small danger" onClick={() => onRemove(banner.id)}>Remove</button>
    </div>
  );
}
