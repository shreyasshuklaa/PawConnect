export function notify(message, error = false) {
  window.dispatchEvent(new CustomEvent("paw:toast", { detail: { message, error } }));
}
