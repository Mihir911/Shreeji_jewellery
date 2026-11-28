import React from "react";

function WhatsAppFab({ waHref }) {
  return (
    <a
      className="wa-fab"
      href={waHref}
      target={waHref.startsWith("https:") ? "_blank" : undefined}
      rel={waHref.startsWith("https:") ? "noopener noreferrer" : undefined}
    >
      <span className="fab-icon">💬</span>
      <span>WhatsApp</span>
    </a>
  );
}

export default WhatsAppFab;
