import { useEffect, useState } from "react";

export default function Toast() {
  const [toast, setToast] = useState(null);
  useEffect(() => {
    let timer;
    function show(event) {
      clearTimeout(timer);
      setToast(event.detail);
      timer = setTimeout(() => setToast(null), 4200);
    }
    window.addEventListener("paw:toast", show);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("paw:toast", show);
    };
  }, []);

  return <div role="status" aria-live="polite">
    {toast && <div className="paw-toast" data-error={toast.error}>
      <span aria-hidden="true">{toast.error ? "!" : "✓"}</span>
      {toast.message}
      <button aria-label="Dismiss notification" onClick={() => setToast(null)}>×</button>
    </div>}
  </div>;
}
