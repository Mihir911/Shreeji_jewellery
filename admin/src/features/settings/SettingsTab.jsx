import { CLEAR_STYLE } from "../../app/constants.js";

export default function SettingsTab({ config, onReload, onExport }) {
  return (
    <section className="tabpage on" id="settingsTab">
      <div className="grid">
        <div className="panel">
          <h3>Store Settings</h3>
          <label htmlFor="wa">WhatsApp Number</label>
          <input id="wa" value={config.whatsapp || ""} readOnly />
          <label htmlFor="cloud">Cloudinary Cloud</label>
          <input id="cloud" value={config.cloudName || ""} readOnly />
          <div className="note">The WhatsApp number and Cloudinary delivery settings are public configuration. Razorpay and payment keys are intentionally not part of this catalogue.</div>
        </div>
        <div className="panel">
          <h3>Catalogue Tools</h3>
          <button className="btn full" onClick={onReload}>Reload from MongoDB</button>
          <button className="btn full" style={CLEAR_STYLE} onClick={onExport}>Export JSON Backup</button>
          <div className="note">Every change is validated by the server and saved to MongoDB.</div>
        </div>
      </div>
    </section>
  );
}
