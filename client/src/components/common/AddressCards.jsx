import React from "react";
import { SHOP_ADDRESSES } from "../../app/constants.js";

function AddressCards({ dark = false }) {
  return (
    <div className={dark ? "address-cards dark" : "address-cards"}>
      {SHOP_ADDRESSES.map(({ branch, lines }) => (
        <address className="address-card" key={branch}>
          <span className="address-branch">{branch}</span>
          <span className="address-lines">
            {lines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </span>
        </address>
      ))}
    </div>
  );
}

export default AddressCards;
