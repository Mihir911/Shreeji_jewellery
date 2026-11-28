export function useToast(setToastText, toastTimer) {
  return function toast(message, ms = 3200) {
    setToastText(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastText(""), ms);
  };
}
