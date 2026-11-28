import { brand } from "../../app/constants.js";

export default function LoginScreen({ status, password, setPassword, login }) {
  return (
    <div className="login">
      <div className="loginbox">
        <div className="brand">
          <img className="brand-mark" src={brand("shreeji-logo-light.png")} alt="Shreeji Jewellers logo" />
          <img className="brand-wordmark" src={brand("shreeji-text-light.png")} alt="Shreeji Jewellers" />
        </div>
        <h1>Admin Dashboard</h1>
        <p className="muted">Separate from the customer website.</p>
        {status === "Password required" || status === "Connecting…" ? null : <div className="error" role="alert" aria-live="assertive">{status}</div>}
        <form onSubmit={login}>
          <input
            name="password"
            type="password"
            placeholder="Password"
            required
            autoFocus
            autoComplete="current-password"
            spellCheck="false"
            aria-label="Administrator password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <button className="btn full" type="submit">Open Dashboard</button>
        </form>
        <small className="muted foot">Private · authorised owner only</small>
      </div>
    </div>
  );
}
