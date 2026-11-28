import { brand } from "../../app/constants.js";

export default function LoadingScreen({ status }) {
  return (
    <div className="login">
      <div className="loginbox">
        <div className="brand">
          <img className="brand-mark" src={brand("shreeji-logo-light.png")} alt="Shreeji Jewellers logo" />
          <img className="brand-wordmark" src={brand("shreeji-text-light.png")} alt="Shreeji Jewellers" />
        </div>
        <h1>Admin Dashboard</h1>
        <p className="muted">{status}</p>
      </div>
    </div>
  );
}
