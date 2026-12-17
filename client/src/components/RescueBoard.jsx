import { useEffect, useState } from "react";
import { notify } from "../notify";
import LiveCapture from "./LiveCapture";
import { rescueApi, rescueBase, authHeaders, mapUrl } from "../rescueApi";
import LocationPicker from "./LocationPicker";

function ReportPhoto({ id, shelterId, proof = false }) {
  const [src, setSrc] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let url;
    const suffix = proof ? "/confirmation" : "/photo";
    const scope = shelterId ? "?shelter=" + shelterId : "";
    fetch(rescueBase + "/" + id + suffix + scope, { headers: authHeaders(), signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error();
        return response.blob();
      })
      .then(blob => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, proof, shelterId]);

  if (error) return <p>Photo unavailable</p>;
  return src ? <a href={src} target="_blank" rel="noreferrer">
    <img src={src} alt={proof ? "Rescue confirmation" : "Reported animal"} onError={() => setError(true)} />
  </a> : <span>Loading photo…</span>;
}


const tabs = {
  received: "Requests received", accepted: "Accepted", assigned: "Rescue pending",
  rescued: "Rescue successful", open: "Open nearby",
};

function BaseLocation({ location, radius, onSave, admin }) {
  const [editing, setEditing] = useState(!location);
  const [point, setPoint] = useState(location);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await rescueApi("/location", {
        method: "PUT", headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(point),
      });
      notify("Shelter location saved");
      onSave();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return <div className="base-location">
    <div className="base-line">
      <strong>{radius} km automatic · up to 100 km by request</strong>
      {location ? <a href={mapUrl(location)} target="_blank" rel="noreferrer">View shelter base ↗</a>
        : <span>Location missing · Nearby alerts paused</span>}
      {!admin && <button disabled={saving || busy} onClick={() => {
        setPoint(location);
        setEditing(!editing);
      }}>{editing ? "Close" : location ? "Edit location" : "Set shelter location"}</button>}
    </div>
    {!admin && editing && <form className="rescue-panel" onSubmit={save}>
      <h3>Set your shelter base</h3>
      <p>Use GPS only at the shelter. Otherwise enter your shelter’s map coordinates. The radius is measured in a straight line from this pin.</p>
      <LocationPicker value={point} onChange={setPoint} onBusy={setBusy} disabled={saving} />
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy || saving || !point}>{saving ? "Saving…" : "Save shelter location"}</button>
    </form>}
  </div>;
}

function ConfirmRescue({ report, act, busy }) {
  const [capture, setCapture] = useState(null);
  function submit(event) {
    event.preventDefault();
    const note = new FormData(event.currentTarget).get("note").trim();
    if (capture) act(report._id, "complete", { ...capture, note });
  }
  return <form className="rescue-confirm" onSubmit={submit}>
    <h3>Confirm this rescue</h3>
    <p>This request stays pending until you confirm. The photo and your location will be visible to your shelter and PawConnect admins.</p>
    <LiveCapture value={capture} onChange={setCapture} disabled={busy} />
    <label>Rescue notes (optional)
      <textarea name="note" rows="2" maxLength={500} placeholder="Where is the animal receiving care?" />
    </label>
    <button type="submit" disabled={busy || !capture}>{busy ? "Saving…" : "Confirm rescue"}</button>
    {!report.rescuedAt && <button type="button" disabled={busy} onClick={() => {
      if (window.confirm("Reopen this request for its original recipients? It will remain in your acceptance history.")) {
        act(report._id, "release");
      }
    }}>Unable to attend? Release request</button>}
  </form>;
}

const date = value => new Date(value).toLocaleString("en-IN");

function Case({ report, shelterId, busy, act }) {
  const { _id, status, rescuedAt, confirmedAt } = report;
  const label = { ...tabs, released: "Released", received: "Received", open: "Open nearby" }[status];
  const reference = <small>Reference {_id} · {date(report.createdAt)}</small>;
  if (report.historyOnly) return <article className="rescue-history">
    <strong>{label}</strong>{reference}
  </article>;
  return <article className="rescue-panel rescue-case">
    <div className="rescue-photos">
      <strong>Reported animal</strong>
      {shelterId && status === "open" ? <p>Photo available after acceptance.</p> :
        <ReportPhoto id={_id} shelterId={shelterId} />}
      {confirmedAt && <><strong>Rescue confirmation</strong>
        <ReportPhoto id={_id} shelterId={shelterId} proof /></>}
    </div>
    <div>
      <span className="case-state" data-state={status}>{label}</span>
      {report.deliveryRadius === 100 && <p>Selected by reporter · Extended range</p>}
      <h3>{report.landmark || "GPS location supplied"}</h3>
      <p>{report.description}</p>
      {report.distance != null && <p>{report.distance} km from the shelter</p>}
      <a href={mapUrl(report)} target="_blank" rel="noreferrer">Report location ↗</a>
      {report.capturedAt && <p>Captured {date(report.capturedAt)} · ±{Math.ceil(report.accuracy)} m</p>}
      {report.confirmationLocation && <div className="capture-details">
        <a href={mapUrl(report.confirmationLocation)} target="_blank" rel="noreferrer">Rescue photo location ↗</a>
        <p>{report.confirmationLocation.latitude.toFixed(5)}, {report.confirmationLocation.longitude.toFixed(5)}
          {" · ±"}{Math.ceil(report.confirmationLocation.accuracy)} m</p>
        <small>Captured {date(report.confirmationLocation.capturedAt)}</small>
      </div>}
      <p>{reference}</p>
      {report.acceptedAt && <p>Accepted {date(report.acceptedAt)}</p>}
      {status === "assigned" && <p>Awaiting rescue confirmation photo</p>}
      {confirmedAt && <p>Rescued {date(rescuedAt)} · Photo confirmed {date(confirmedAt)}</p>}
      {report.confirmationNote && <p>{report.confirmationNote}</p>}
      {!shelterId && status === "open" && <button type="submit" disabled={busy} onClick={() => act(_id, "accept")}>Accept rescue</button>}
      {!shelterId && status === "assigned" && <ConfirmRescue report={report} busy={busy} act={act} />}
    </div>
  </article>;
}
export default function RescueBoard({ shelterId }) {
  const [status, setStatus] = useState(shelterId ? "accepted" : "open");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let controller;
    async function load() {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      try {
        const base = shelterId ? "/shelters/" + shelterId : "";
        const result = await rescueApi(base + "?status=" + status + "&page=" + page, { signal: current.signal });
        if (!current.signal.aborted) {
          setData(result);
          setError("");
        }
      } catch (err) {
        if (!current.signal.aborted) {
          setError(err.message);
          setData(null);
        }
      }
    }
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 15000);
    return () => { clearInterval(timer); controller?.abort(); };
  }, [status, page, refresh, shelterId]);

  function show(next, number = 1) {
    setData(null);
    setError("");
    setPage(number);
    setStatus(next);
    setRefresh(value => value + 1);
  }

  function refreshAlerts() {
    window.dispatchEvent(new Event("paw:alerts"));
  }

  async function act(id, action, body) {
    setBusy(true);
    try {
      const result = await rescueApi("/" + id + "/" + action, {
        method: "PATCH",
        ...(body && {
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      });
      notify(result.message);
      show({ accept: "assigned", complete: "rescued", release: "open" }[action]);
    } catch (err) {
      notify(err.message, true);
      setError(err.message);
      setRefresh(n => n + 1);
    } finally {
      setBusy(false);
      refreshAlerts();
    }
  }

  return <section className="rescue-board" aria-label="Rescue dashboard">
    <div className="base-line">
      <h2>Rescue dashboard</h2>
      <button disabled={busy} onClick={() => setRefresh(n => n + 1)}>Refresh</button>
    </div>
    {error && <div role="alert">{error}</div>}
    {!data && !error && <p role="status">Loading reports…</p>}
    {data && <>
      <BaseLocation location={data.location} radius={data.radiusKm} admin={!!shelterId}
        key={JSON.stringify(data.location)} onSave={() => { show("open"); refreshAlerts(); }} />
      <div className="rescue-metrics">
        {Object.entries(tabs).map(([key, label]) => <button key={key} aria-pressed={status === key}
          disabled={busy} onClick={() => show(key)}>
          <span>{label}</span><strong>{data.counts[key]}</strong>
        </button>)}
      </div>
      <p className="metric-note">Each report counts once. Accepted includes released requests. Successful rescues require a photo.</p>
      {!data.reports.length && <p>No reports in this view.</p>}
      {data.reports.map(report => <Case key={report._id} report={report} shelterId={shelterId} act={act} busy={busy} />)}
      <div className="rescue-actions">
        {page > 1 && <button disabled={busy} onClick={() => show(status, page - 1)}>Previous</button>}
        {data.more && <button disabled={busy} onClick={() => show(status, page + 1)}>Next</button>}
      </div>
    </>}
  </section>;
}
