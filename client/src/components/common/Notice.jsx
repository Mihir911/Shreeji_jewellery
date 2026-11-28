import React from "react";

function Notice({ notice, setNotice }) {
  return (
    <div className="notice" role="status">
      {notice}
      <button
        onClick={() => setNotice("")}
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  );
}

export default Notice;
