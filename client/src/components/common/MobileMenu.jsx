import React from "react";
import { MOBILE_LINKS } from "../../app/constants.js";
import { useFocusTrap } from "../../hooks/useFocusTrap.js";

function MobileMenu({ menu, setMenu, setSearch }) {
  const menuRef = useFocusTrap(menu, "button");
  return (
    <aside
      ref={menuRef}
      className={"mobile-menu" + (menu ? " on" : "")}
      aria-label="Mobile menu"
      aria-hidden={!menu}
      inert={!menu}
    >
      <div className="mobile-menu-head">
        <a className="logo" href="/" onClick={() => setMenu(false)}>
          <img className="logo-img" src="/brand/shreeji-text.png" alt="Shreeji Jewellers" />
        </a>
        <button
          className="iconbtn"
          type="button"
          aria-label="Close menu"
          onClick={() => setMenu(false)}
        >
          ×
        </button>
      </div>
      <button
        className="mobile-link"
        type="button"
        onClick={() => {
          setMenu(false);
          setSearch(true);
        }}
      >
        Search
      </button>
      {MOBILE_LINKS.map(([href, label]) => (
        <a key={href} href={href} onClick={() => setMenu(false)}>
          {label}
        </a>
      ))}
    </aside>
  );
}

export default MobileMenu;
