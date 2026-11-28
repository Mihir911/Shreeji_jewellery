import { HERO_LABEL_STYLE } from "../../app/constants.js";

export default function Hero({ status }) {
  return (
    <div className="hero">
      <div>
        <p className="muted" style={HERO_LABEL_STYLE}>Store control room</p>
        <h1>Premium Dashboard</h1>
      </div>
      <div className="status">{status}</div>
    </div>
  );
}
