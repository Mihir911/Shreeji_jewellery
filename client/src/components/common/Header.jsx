import React from "react";
import { NAV_LINKS } from "../../app/constants.js";

function Header({
  scrolled,
  path,
  category,
  collection,
  wishlistLength,
  basketLength,
  setSearch,
  menu,
  setMenu,
}) {
  return (
    <header className={"header" + (scrolled ? " scrolled" : "")}>
      <nav className="nav" aria-label="Main">
        <a className="nav-logo" href="/" aria-label="Shreeji Jewellers home">
          <img src="/brand/shreeji-logo.png" alt="Shreeji Jewellers logo" />
        </a>
        {NAV_LINKS.map(([href, label]) => {
          const active =
            href === "/"
              ? path === "/"
              : path.startsWith(href) ||
                (href === "/shop/" && !!category) ||
                (href === "/collections/" && !!collection);
          return (
            <a
              key={href}
              href={href}
              className={active ? "on" : ""}
              aria-current={active ? "page" : undefined}
            >
              {label}
            </a>
          );
        })}
      </nav>
      <a className="logo" href="/">
        <img className="logo-img" src="/brand/shreeji-text.png" alt="Shreeji Jewellers" />
      </a>
      <div className="header-actions">
        <button
          className="iconbtn"
          type="button"
          aria-label="Search jewellery"
          onClick={() => setSearch(true)}
        >
          ⌕
        </button>
        <a className="iconbtn" href="/wishlist/" aria-label="Wishlist">
          ♡ <span className="count">{wishlistLength}</span>
        </a>
        <a className="iconbtn" href="/enquiry/" aria-label="Enquiry basket">
          ♧<span className="count">{basketLength}</span>
        </a>
        <button
          className="iconbtn mobile-trigger"
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          Menu
        </button>
      </div>
    </header>
  );
}

export default Header;
