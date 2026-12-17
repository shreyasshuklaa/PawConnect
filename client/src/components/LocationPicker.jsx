import { useState } from "react";
import { mapUrl } from "../rescueApi";

export default function LocationPicker({ value, onChange, onBusy, disabled }) {
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [coords, setCoords] = useState(() => [value?.latitude ?? "", value?.longitude ?? ""]);

  function locate() {
    function finish(message) {
      setHint(message);
      setBusy(false);
      onBusy(false);
    }
    const fallback = () => finish("Location unavailable. Allow GPS access or enter map coordinates below.");
    if (!navigator.geolocation) return fallback();
    setHint("");
    onChange(null);
    setCoords(["", ""]);
    setBusy(true);
    onBusy(true);
    navigator.geolocation.getCurrentPosition(({ coords: { latitude, longitude, accuracy } }) => {
      setCoords([latitude, longitude]);
      onChange({ latitude, longitude, accuracy });
      finish("");
    }, fallback, { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 });
  }

  function edit(index, input) {
    const next = [...coords];
    next[index] = input;
    setCoords(next);
    const [latitude, longitude] = next.map(Number);
    const valid = next.every(n => String(n).trim() !== "") &&
      Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
    onChange(valid ? { latitude, longitude } : null);
    setHint(valid ? "" : "Enter both latitude and longitude.");
  }

  return <div className="location-picker">
    <button type="button" onClick={locate} disabled={busy || disabled}>
      {busy ? "Locating…" : "Use my current location"}
    </button>
    <details>
      <summary>Enter or correct map coordinates</summary>
      <p>Drop a pin in Google Maps and copy the two numbers, latitude first.</p>
      <div className="coordinate-pair">
        {["Latitude", "Longitude"].map((label, index) => (
          <label key={label}>{label}
            <input type="number" step="any" min={index ? -180 : -90} max={index ? 180 : 90}
              disabled={busy || disabled} value={coords[index]} onChange={e => edit(index, e.target.value)} />
          </label>
        ))}
      </div>
    </details>
    {hint && <p role="status">{hint}</p>}
    {value && <div className="gps-result" role="status">
      <a href={mapUrl(value)} target="_blank" rel="noreferrer">Check on map ↗</a>
      <p>{value.latitude.toFixed(5)}, {value.longitude.toFixed(5)}
        {value.accuracy != null && " · ±" + Math.ceil(value.accuracy) + " m"}</p>
    </div>}
  </div>;
}
