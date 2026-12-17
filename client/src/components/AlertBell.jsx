import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { rescueApi } from "../rescueApi";
import { notify } from "../notify";

export default function AlertBell({ role }) {
  const [alerts, setAlerts] = useState(null);
  const admin = role === "admin";
  const title = admin ? "Pending shelter registrations" : "Open rescue requests";
  useEffect(() => {
    let previous;
    let controller;
    async function refresh() {
      if (document.hidden) return;
      controller?.abort();
      const current = new AbortController();
      controller = current;
      try {
        const data = await rescueApi("/notifications", { signal: current.signal });
        if (current.signal.aborted) return;
        if (previous && data.count && (data.count > previous.count ||
            (data.count === previous.count && data.latest !== previous.latest))) {
          notify(admin ? "New shelter registration awaiting approval" : "New animal rescue request");
        }
        previous = data;
        setAlerts(data);
      } catch {
        if (!current.signal.aborted) setAlerts(null);
      }
    }
    refresh();
    const timer = setInterval(refresh, 15000);
    window.addEventListener("paw:alerts", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller?.abort();
      clearInterval(timer);
      window.removeEventListener("paw:alerts", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [admin]);

  if (!alerts && !admin) return null;
  const label = title + (alerts ? " (" + alerts.count + ")" : "");
  return <Link className="alert-bell" to={admin ? "/admin/dashboard?status=pending" : "/shelter/rescues"}
    aria-label={label} title={label}>
    <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 10a7 7 0 0 1 14 0c0 4 2 5 2 7H3c0-2 2-3 2-7M10 20q2 3 4 0M12 2v1"/>
    </svg>
    {alerts?.count > 0 && <span>{alerts.count > 99 ? "99+" : alerts.count}</span>}
  </Link>;
}
