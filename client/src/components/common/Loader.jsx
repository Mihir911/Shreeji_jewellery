import React from "react";

function Loader({ loading }) {
  return (
    <div
      className={loading ? "loader" : "loader hide"}
      aria-hidden={!loading}
    >
      <div className="loader-inner">
        <div className="loader-logo">
          <img className="loader-img" src="/brand/shreeji-text-light.png" alt="Shreeji Jewellers" />
        </div>
        <div className="loader-line" />
      </div>
    </div>
  );
}

export default Loader;
