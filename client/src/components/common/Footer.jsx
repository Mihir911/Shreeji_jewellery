import React from "react";
import AddressCards from "./AddressCards.jsx";
import {
  FOOTER_BOTTOM_RIGHT,
  FOOTER_COPYRIGHT,
  FOOTER_DEVELOPER,
  FOOTER_DEVELOPER_URL,
  FOOTER_LINK_GROUPS,
  FOOTER_TAGLINE,
  FOOTER_TALK,
} from "../../app/constants.js";

function Footer({ waHref, ai, setAi }) {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <a className="logo" href="/">
            <img className="logo-img" src="/brand/shreeji-text.png" alt="Shreeji Jewellers" />
          </a>
          <p>{FOOTER_TAGLINE}</p>
        </div>
        {FOOTER_LINK_GROUPS.map(({ title, links }) => (
          <div key={title}>
            <h3>{title}</h3>
            {links.map(([label, href]) => (
              <a href={href} key={href}>
                {label}
              </a>
            ))}
          </div>
        ))}
        <div>
          <h3>{FOOTER_TALK.title}</h3>
          {FOOTER_TALK.links.map(([label, href]) => (
            <a href={href} key={href}>
              {label}
            </a>
          ))}
          <a href={waHref} className="footer-talk">
            {FOOTER_TALK.whatsapp}
          </a>
          <button
            type="button"
            className="footer-talk"
            onClick={() => setAi(!ai)}
          >
            {FOOTER_TALK.stylist}
          </button>
          <p>{FOOTER_TALK.note}</p>
        </div>
      </div>
      <div className="footer-visit">
        <h3>Visit us</h3>
        <AddressCards dark />
      </div>
      <div className="footer-bottom">
        <span>
          {FOOTER_COPYRIGHT}
          <a
            className="developed"
            href={FOOTER_DEVELOPER_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            {FOOTER_DEVELOPER}
          </a>
        </span>
        <span>{FOOTER_BOTTOM_RIGHT}</span>
      </div>
    </footer>
  );
}

export default Footer;
