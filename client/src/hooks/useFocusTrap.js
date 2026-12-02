import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useFocusTrap(active, initialSelector) {
  const ref = useRef(null);
  useEffect(() => {
    if (!active) return;
    const node = ref.current;
    if (!node) return;
    const previous = document.activeElement;
    const focusable = () =>
      [...node.querySelectorAll(FOCUSABLE)].filter(
        (element) =>
          element instanceof HTMLElement && element.getClientRects().length > 0,
      );
    const target = initialSelector ? node.querySelector(initialSelector) : null;
    (target instanceof HTMLElement ? target : focusable()[0] || node).focus?.();
    const onKey = (event) => {
      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    node.addEventListener("keydown", onKey);
    return () => {
      node.removeEventListener("keydown", onKey);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [active, initialSelector]);
  return ref;
}
