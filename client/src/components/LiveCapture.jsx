import { useCallback, useEffect, useRef, useState } from "react";
import { captureFrame } from "../preparePhoto";
import { mapUrl } from "../rescueApi";

function stop(stream) {
  stream?.getTracks().forEach(track => track.stop());
}

export default function LiveCapture({ value, onChange, disabled }) {
  const video = useRef(null);
  const session = useRef(0);
  const [mode, setMode] = useState("idle");
  const [facing, setFacing] = useState("environment");
  const [error, setError] = useState("");

  const release = useCallback(element => {
    session.current++;
    if (element) {
      stop(element.srcObject);
      element.srcObject = null;
    }
  }, []);

  const close = useCallback(() => {
    release(video.current);
    setMode("idle");
  }, [release]);

  useEffect(() => {
    const element = video.current;
    const pause = () => { if (document.hidden) close(); };
    document.addEventListener("visibilitychange", pause);
    window.addEventListener("pagehide", close);
    return () => {
      release(element);
      document.removeEventListener("visibilitychange", pause);
      window.removeEventListener("pagehide", close);
    };
  }, [close, release]);

  async function open(camera) {
    close();
    const active = session.current;
    setError("");
    if (!window.isSecureContext) return setError("Open PawConnect over HTTPS to use the camera and location.");
    if (!navigator.mediaDevices?.getUserMedia || !navigator.geolocation) {
      return setError("Camera or location unavailable. Open this page in an updated mobile or desktop browser.");
    }
    setMode("opening");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: camera }, width: { ideal: 1280 }, height: { ideal: 960 } },
      });
      if (session.current !== active) return stop(stream);
      const track = stream.getVideoTracks()[0];
      track.onended = () => {
        if (session.current === active) {
          close();
          setError("Camera disconnected. Please reopen it.");
        }
      };
      setFacing(track.getSettings?.().facingMode || camera);
      video.current.srcObject = stream;
      await video.current.play();
      if (session.current === active) setMode("live");
    } catch (err) {
      if (active !== session.current) return;
      close();
      setError(err.name === "NotAllowedError" ?
        "Allow camera access in browser settings, then try again." :
        "Could not start the camera. Check that it is connected and not busy.");
    }
  }

  function take() {
    setError("");
    let photo;
    const capturedAt = new Date().toISOString();
    try {
      photo = captureFrame(video.current);
    } catch {
      return setError("Camera frame unavailable. Please try again.");
    }
    close();
    const active = session.current;
    setMode("locating");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (active !== session.current) return;
      const { latitude, longitude, accuracy } = coords;
      onChange({ photo, latitude, longitude, accuracy, capturedAt });
      setMode("idle");
    }, err => {
      if (active !== session.current) return;
      setError(err.code === 1 ? "Allow location in browser settings, then retake the photo." :
        "Could not locate you. Enable location services and retake the photo.");
      setMode("idle");
    }, { maximumAge: 0, enableHighAccuracy: true, timeout: 18000 });
  }

  return <div className="live-capture">
    <strong>Live photo &amp; location</strong>
    <p>Take a photo at the scene. Allow camera and location access. Avoid faces and personal details.</p>
    <video ref={video} muted playsInline autoPlay hidden={!["opening", "live"].includes(mode)} aria-label="Live camera preview" />
    {value && <>
      <img src={value.photo} alt="Captured animal" />
      <div className="capture-details">
        <a href={mapUrl(value)} target="_blank" rel="noreferrer">Check capture location ↗</a>
        <p>{value.latitude.toFixed(5)}, {value.longitude.toFixed(5)} · ±{Math.ceil(value.accuracy)} m</p>
        <small>{new Date(value.capturedAt).toLocaleString("en-IN")}</small>
      </div>
    </>}
    {mode === "opening" && <p role="status">Starting camera…</p>}
    {mode === "locating" && <p role="status">Getting your current location…</p>}
    {error && <p role="alert">{error}</p>}
    <div className="camera-controls">
      {mode === "idle" && <button type="button" disabled={disabled} onClick={() => {
        onChange(null);
        open(facing);
      }}>{value ? "Retake photo" : "Open camera"}</button>}
      {mode === "live" && <>
        <button type="button" onClick={take}>Take photo</button>
        <button type="button" onClick={() => open(facing === "environment" ? "user" : "environment")}>Switch camera</button>
      </>}
      {mode !== "idle" && <button type="button" onClick={close}>Cancel</button>}
    </div>
  </div>;
}
