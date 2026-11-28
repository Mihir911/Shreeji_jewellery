export default function Toast({ toastText }) {
  return <div className={"toast" + (toastText ? " show" : "")} role="status" aria-live="polite">{toastText}</div>;
}
