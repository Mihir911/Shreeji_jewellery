import { esc } from "../../lib/format.js";

export default function BannerItem({ banner, onRemove }) {
  return (
    <div className="listitem">
      <b>{esc(banner.title)}</b>
      <small>{esc(banner.eyebrow)} · {esc(banner.path)}</small>
      <br />
      <button className="small danger" onClick={() => onRemove(banner.id)}>Remove</button>
    </div>
  );
}
