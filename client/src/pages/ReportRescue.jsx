import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { rescueApi } from "../rescueApi";
import LiveCapture from "../components/LiveCapture";

export default function ReportRescue() {
  const [capture, setCapture] = useState(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [reference, setReference] = useState("");

  const [coverage, setCoverage] = useState(null);
  const [chosen, setChosen] = useState([]);
  const lookup = useRef(null);

  useEffect(() => () => lookup.current?.abort(), []);

  async function checkNearby(next) {
    lookup.current?.abort();
    setCapture(next);
    setChosen([]);
    setCoverage(null);
    setError("");
    if (!next) return;
    const controller = new AbortController();
    lookup.current = controller;
    try {
      const result = await rescueApi("/nearby", {
        method: "POST", signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ latitude: next.latitude, longitude: next.longitude }),
      });
      if (controller.signal.aborted) return;
      setCoverage(result);
      if (result.automatic) setChosen([result.shelters[0].id]);
    } catch {
      if (!controller.signal.aborted) setCoverage({ failed: true });
    }
  }

  function choose(id, checked) {
    setChosen(previous => checked ? [...previous, id] : previous.filter(key => key !== id));
  }

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const description = form.get("description").trim();
    const landmark = form.get("landmark").trim();
    if (!capture) return setError("Take a live photo with your location first.");
    if (!chosen.length) return setError("Choose a shelter before sending.");
    if (!description) return setError("Describe the animal and its condition.");
    setSending(true);
    setError("");
    try {
      const data = await rescueApi("", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, landmark, ...capture, shelterIds: chosen, automatic: coverage.automatic }),
      });
      if (!data.id || !data.shelters?.length) {
        return setError("Delivery could not be confirmed. Please check the server.");
      }
      setReference(data);
      setCapture(null);
      window.dispatchEvent(new Event("paw:alerts"));
    } catch (err) {
      if (err.status === 409) await checkNearby(capture);
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return <div className="rescue-page">
    <Navbar />
    <main className="rescue-wrap report-wrap">
      <Link to="/">← Home</Link>
      {reference ? <section className="rescue-panel" role="status">
        <h1>Report submitted</h1>
        <p>Reference <strong>{reference.id}</strong></p>
        <p>Sent to {reference.shelters.map(s => s.name).join(", ")}. Waiting for a shelter to accept.</p>
        <p>A response is not guaranteed. For urgent help, contact a local animal rescue service directly.</p>
        <Link to="/" className="primary-btn">Back to home</Link>
      </section> : <section className="rescue-panel">
        <span className="rescue-label">ANIMAL RESCUE · NO LOGIN NEEDED</span>
        <h1>Report an injured animal</h1>
        <p>For immediate help, contact a local rescue service too. This form does not dispatch an emergency team.</p>
        <form onSubmit={submit}>
          <LiveCapture value={capture} onChange={checkNearby} disabled={sending} />
          {capture && <section className="rescue-match" aria-label="Nearby shelters" aria-live="polite">
            {!coverage ? <p>Checking for nearby shelters…</p> :
              coverage.failed ? <p>Could not check shelter availability. Nothing was sent.</p> :
              coverage.automatic ? <>
                <h2>Nearest shelter within {coverage.radiusKm} km</h2>
                <p><strong>{coverage.shelters[0].name}</strong> · {coverage.shelters[0].distance} km away</p>
                <small>Automatically selected. Only this shelter will receive your report when you send it.</small>
              </> : <>
                <h2>No approved shelter within {coverage.radiusKm} km</h2>
                {coverage.shelters.length ? <>
                  <p>You can send this request to one or more shelters within {coverage.extendedKm} km. Select who should receive it.</p>
                  {coverage.shelters.map(s => <label className="match-option" key={s.id}>
                    <input type="checkbox" checked={chosen.includes(s.id)} disabled={sending}
                      onChange={event => choose(s.id, event.target.checked)} />
                    <strong>{s.name}</strong><span>{s.distance} km</span>
                  </label>)}
                </> : <p role="alert">No approved shelters found within {coverage.extendedKm} km either. Nothing has been sent. Please contact a local animal rescue service directly.</p>}
              </>}
            {coverage && <button type="button" disabled={sending} onClick={() => checkNearby(capture)}>Check again</button>}
          </section>}
          <label htmlFor="description">What happened?</label>
          <textarea name="description" id="description" rows={4} required maxLength={1000}
            placeholder="Describe the animal, visible injuries and when you saw it." />
          <label htmlFor="landmark">Address, city or landmark (optional)</label>
          <input id="landmark" name="landmark" maxLength={240} placeholder="Street, area, city or nearest gate" />
          {chosen.length > 0 && <label className="report-consent" key={chosen.join(",")}>
            <input type="checkbox" required disabled={sending} />
            I confirm the location and agree to share this photo and report with the selected {chosen.length === 1 ? "shelter" : "shelters"} and PawConnect administrators.
          </label>}
          {error && <div className="error-message" role="alert">{error}</div>}
          <button type="submit" disabled={!chosen.length || sending}>
            {sending ? "Sending…" : chosen.length > 0 ? "Send to " + chosen.length + (chosen.length === 1 ? " shelter →" : " shelters →") : "Send rescue request"}
          </button>
        </form>
      </section>}
    </main>
  </div>;
}
