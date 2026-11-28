import { TABS } from "../../app/constants.js";

export default function TabNav({ tab, setTab }) {
  return (
    <div className="tabs">
      {TABS.map(([key, label]) => (
        <button
          key={key}
          className={"tab" + (tab === key ? " on" : "")}
          onClick={() => setTab(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
