import React from "react";
import { AI_PLACEHOLDER } from "../../app/constants.js";
import { useFocusTrap } from "../../hooks/useFocusTrap.js";

function AiStylist({ ai, setAi, aiLog, aiInput, setAiInput, askAI }) {
  const dialogRef = useFocusTrap(ai, "input");
  return (
    <>
      <button
        className="ai-fab"
        type="button"
        aria-expanded={ai}
        onClick={() => setAi(!ai)}
      >
        <span className="fab-icon">✦</span>
        <span>Style Assistant</span>
      </button>
      {ai && (
        <div
          ref={dialogRef}
          className="ai-box on"
          role="dialog"
          aria-modal="true"
          aria-label="Shreeji style assistant"
        >
          <div className="ai-head">
            <b>Shreeji Style Assistant</b>
            <button
              className="iconbtn"
              type="button"
              aria-label="Close style assistant"
              onClick={() => setAi(false)}
            >
              ×
            </button>
          </div>
          <div className="ai-log">
            <p>
              <b>Assistant:</b> I match catalogue pieces by keyword, category
              and budget. This on-site matcher is not a language model.
            </p>
            {aiLog.map((m, i) => (
              <React.Fragment key={i}>
                <p>
                  <b>You:</b> {m.q}
                </p>
                <p>
                  <b>Assistant:</b> {m.a}
                </p>
              </React.Fragment>
            ))}
          </div>
          <form className="ai-input" onSubmit={askAI}>
            <input
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder={AI_PLACEHOLDER}
              aria-label="Message the style assistant"
            />
            <button type="submit" aria-label="Ask style assistant">
              →
            </button>
          </form>
        </div>
      )}
    </>
  );
}

export default AiStylist;
