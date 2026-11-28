import React from "react";
import { ANNOUNCEMENTS } from "../../app/constants.js";

function AnnouncementBar() {
  return (
    <div className="announce">
      <div className="marquee">
        {[0, 1].map((i) => (
          <React.Fragment key={i}>
            {ANNOUNCEMENTS.map((text) => (
              <span key={text}>{text}</span>
            ))}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

export default AnnouncementBar;
