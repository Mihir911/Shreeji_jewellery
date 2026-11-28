import { brand } from "../../app/constants.js";

export default function AdminHeader({ onOpenStore, onLogout }) {
  return (
    <header>
      <div className="brand">
        <img className="brand-mark" src={brand("shreeji-logo-light.png")} alt="Shreeji Jewellers logo" />
        <img className="brand-wordmark" src={brand("shreeji-text-light.png")} alt="Shreeji Jewellers" />
        <small>ADMIN</small>
      </div>
      <div className="actions">
        <button className="sync" onClick={onOpenStore} title="Open the storefront">OPEN WEBSITE</button>
        <button className="outline" onClick={onLogout}>Logout</button>
      </div>
    </header>
  );
}
