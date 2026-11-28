import React from "react";
import { AI_PLACEHOLDER } from "../../app/constants.js";

function AiStylist({ ai, setAi, aiLog, aiInput, setAiInput, askAI }) {
  return (
    <>
      <button
        className="ai-fab"
        type="button"
        aria-expanded={ai}
        onClick={() => setAi(!ai)}
      >
        <span className="fab-icon">✦</span>
        <span>AI Stylist</span>
      </button>
      {ai && (
        <div
          className="ai-box on"
          role="dialog"
          aria-label="Shreeji AI Stylist"
        >
          <div className="ai-head">
            <b>Shreeji AI Stylist</b>
            <button
              className="iconbtn"
              type="button"
              aria-label="Close AI stylist"
              onClick={() => setAi(false)}
            >
              ×
            </button>
          </div>
          <div className="ai-log">
            <p>
              <b>AI:</b> Tell me your budget, jewellery type or occasion and
              I’ll shortlist products.
            </p>
            {aiLog.map((m, i) => (
              <React.Fragment key={i}>
                <p>
                  <b>You:</b> {m.q}
                </p>
                <p>
                  <b>AI:</b> {m.a}
                </p>
              </React.Fragment>
            ))}
          </div>
          <form className="ai-input" onSubmit={askAI}>
            <input
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder={AI_PLACEHOLDER}
              aria-label="Message the AI stylist"
            />
            <button type="submit" aria-label="Ask AI stylist">
              →
            </button>
          </form>
        </div>
      )}
    </>
  );
}

export default AiStylist;
