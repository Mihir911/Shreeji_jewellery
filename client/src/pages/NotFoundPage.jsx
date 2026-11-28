import React from "react";

function NotFoundPage() {
  return (
    <section className="section">
      <h1>Piece not found.</h1>
      <p>This page may have moved or is no longer published.</p>
      <a className="btn" href="/shop/">
        Explore the catalogue
      </a>
    </section>
  );
}

export default NotFoundPage;
