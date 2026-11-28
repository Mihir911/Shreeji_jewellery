import React from "react";
import AddressCards from "../components/common/AddressCards.jsx";

function ContactPage({ number, setNotice }) {
  return (
    <>
      <section className="pagehero reveal">
        <div className="eyebrow">Private concierge</div>
        <h1>Talk to us.</h1>
        <p>
          Need help choosing a gift, engagement ring or complete look? Start
          here.
        </p>
      </section>
      <section className="section">
        <div className="contact-grid">
          <aside className="contact-card reveal-left">
            <div className="eyebrow light">WhatsApp support</div>
            <h2>A little help, beautifully done.</h2>
            <p>
              Discuss sizes, styles, current prices and purchasing details
              directly.
            </p>
            <a className="btn cream" href="/enquiry/">
              Review your enquiry
            </a>
          </aside>
          <form
            className="form reveal-right"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const message =
                "Hello Shreeji Jewellers! I would like help with " +
                data.get("occasion") +
                ".\n\n" +
                data.get("message");
              if (!/^[1-9]\d{7,14}$/.test(number || ""))
                return setNotice("WhatsApp contact is not configured yet.");
              window.open(
                "https://wa.me/" +
                  number +
                  "?text=" +
                  encodeURIComponent(message),
                "_blank",
                "noopener,noreferrer",
              );
            }}
          >
            <label className="full">
              I am looking for
              <select name="occasion">
                <option>Engagement Ring</option>
                <option>Gift</option>
                <option>Wedding Jewellery</option>
                <option>Everyday Jewellery</option>
              </select>
            </label>
            <label className="full">
              How can we help?
              <textarea
                name="message"
                required
                maxLength={2000}
                placeholder="Tell us your occasion, style preference or questions"
              />
            </label>
            <p className="full">
              This message opens in WhatsApp. No personal information is
              stored on the website.
            </p>
            <button className="btn full" type="submit">
              Continue on WhatsApp
            </button>
          </form>
        </div>
      </section>
      <section className="section visit-section reveal">
        <div className="section-head">
          <div>
            <div className="eyebrow">Our branches</div>
            <h2>Find us in Gadhada and Surat.</h2>
          </div>
          <p>
            Two places to see the collection in person and discuss what you
            have in mind.
          </p>
        </div>
        <AddressCards />
      </section>
    </>
  );
}

export default ContactPage;
